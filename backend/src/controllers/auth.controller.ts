import bcrypt from "bcryptjs";
import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { Challenge } from "../models/challenge.model.js";
import { DailyLog } from "../models/dailyLog.model.js";
import { Exercise } from "../models/exercise.model.js";
import { FoodLog } from "../models/foodLog.model.js";
import { PendingRegistration } from "../models/pendingRegistration.model.js";
import { Recipe } from "../models/recipe.model.js";
import { User, type IUser } from "../models/user.model.js";
import {
  deleteCloudinaryImage,
  deleteCloudinaryVideo,
  uploadImageBuffer,
} from "../services/cloudinary.service.js";
import {
  sendAccountDeleteOtp,
  sendPasswordResetOtp,
  sendRegistrationOtp,
} from "../services/mail.service.js";
import { HttpError } from "../utils/httpError.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100),
  fitnessGoal: z.string().trim().max(160).optional(),
  weightUnit: z.enum(["kg", "lbs"]).optional(),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  otp: z.string().trim().length(6),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  otp: z.string().trim().length(6),
  newPassword: z.string().min(6).max(100),
});

const deleteAccountSchema = z.object({
  otp: z.string().trim().length(6),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  fitnessGoal: z.string().trim().max(160).optional(),
  weightUnit: z.enum(["kg", "lbs"]).optional(),
  dailyCalorieGoal: z.coerce.number().min(500).max(10000).optional(),
  dailyProteinGoal: z.coerce.number().min(10).max(600).optional(),
  dailyFiberGoal: z.coerce.number().min(5).max(200).optional(),
});

function signToken(userId: string): string {
  const secret = env.jwtSecret;
  if (!secret) {
    throw new HttpError(500, "JWT_SECRET is not configured in backend/.env");
  }
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign({ userId }, secret, options);
}

function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function sanitizeUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    fitnessGoal: user.fitnessGoal,
    weightUnit: user.weightUnit,
    dailyCalorieGoal: user.dailyCalorieGoal ?? 2200,
    dailyProteinGoal: user.dailyProteinGoal ?? 120,
    dailyFiberGoal: user.dailyFiberGoal ?? 30,
    createdAt: user.createdAt,
  };
}

/** Step 1: Send 6-digit email OTP before creating account */
export async function sendRegisterOtp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email });
    if (existing) {
      throw new HttpError(409, "An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = hashOtp(otp);
    const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await PendingRegistration.findOneAndUpdate(
      { email: data.email },
      {
        name: data.name,
        email: data.email,
        passwordHash,
        fitnessGoal: data.fitnessGoal || "Build strength & stay consistent",
        weightUnit: data.weightUnit || "kg",
        otpHash,
        otpExpiresAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await sendRegistrationOtp(data.email, data.name, otp);

    res.status(200).json({
      message: "A 6-digit verification code has been sent to your email",
    });
  } catch (error) {
    next(error);
  }
}

/** Step 2: Verify registration OTP and create the real User account */
export async function verifyRegisterOtp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = verifyOtpSchema.parse(req.body);
    const pending = await PendingRegistration.findOne({ email: data.email });

    if (!pending || pending.otpExpiresAt.getTime() < Date.now()) {
      throw new HttpError(400, "Verification code expired. Please request a new one.");
    }

    if (pending.otpHash !== hashOtp(data.otp)) {
      throw new HttpError(400, "Invalid verification code");
    }

    const existing = await User.findOne({ email: pending.email });
    if (existing) {
      await PendingRegistration.deleteOne({ _id: pending._id });
      throw new HttpError(409, "An account with this email already exists");
    }

    const user = await User.create({
      name: pending.name,
      email: pending.email,
      passwordHash: pending.passwordHash,
      fitnessGoal: pending.fitnessGoal,
      weightUnit: pending.weightUnit,
    });

    await PendingRegistration.deleteOne({ _id: pending._id });

    const token = signToken(user._id.toString());
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select("+passwordHash");
    if (!user) {
      throw new HttpError(401, "Invalid email or password");
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Invalid email or password");
    }

    const token = signToken(user._id.toString());
    res.status(200).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = forgotSchema.parse(req.body);
    const user = await User.findOne({ email: data.email });

    if (!user) {
      throw new HttpError(404, "No account found with this email");
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendPasswordResetOtp(user.email, user.name, otp);

    res.status(200).json({
      message: "A 6-digit password reset code has been sent to your email",
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyResetOtp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = verifyOtpSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select(
      "+resetOtpHash +resetOtpExpiresAt"
    );

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() < Date.now()
    ) {
      throw new HttpError(400, "Reset code has expired. Please request a new one.");
    }

    if (user.resetOtpHash !== hashOtp(data.otp)) {
      throw new HttpError(400, "Invalid verification code");
    }

    res.status(200).json({ valid: true, message: "Code verified" });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = resetPasswordSchema.parse(req.body);
    const user = await User.findOne({ email: data.email }).select(
      "+resetOtpHash +resetOtpExpiresAt"
    );

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() < Date.now()
    ) {
      throw new HttpError(400, "Reset code has expired. Please request a new one.");
    }

    if (user.resetOtpHash !== hashOtp(data.otp)) {
      throw new HttpError(400, "Invalid verification code");
    }

    user.passwordHash = await bcrypt.hash(data.newPassword, 10);
    user.resetOtpHash = null;
    user.resetOtpExpiresAt = null;
    await user.save();

    res.status(200).json({ message: "Password updated successfully. You can now sign in." });
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      throw new HttpError(404, "User not found");
    }
    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = updateProfileSchema.parse(req.body);
    const user = await User.findById(req.userId);
    if (!user) {
      throw new HttpError(404, "User not found");
    }

    if (data.name !== undefined) user.name = data.name;
    if (data.fitnessGoal !== undefined) user.fitnessGoal = data.fitnessGoal;
    if (data.weightUnit !== undefined) user.weightUnit = data.weightUnit;
    if (data.dailyCalorieGoal !== undefined) user.dailyCalorieGoal = data.dailyCalorieGoal;
    if (data.dailyProteinGoal !== undefined) user.dailyProteinGoal = data.dailyProteinGoal;
    if (data.dailyFiberGoal !== undefined) user.dailyFiberGoal = data.dailyFiberGoal;

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer, `avatars/${user._id.toString()}`);
      if (user.avatarPublicId) {
        await deleteCloudinaryImage(user.avatarPublicId);
      }
      user.avatarUrl = uploaded.url;
      user.avatarPublicId = uploaded.publicId;
    }

    await user.save();
    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    next(error);
  }
}

/** Step 1: Send 6-digit OTP to confirm permanent account deletion */
export async function sendDeleteAccountOtp(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      throw new HttpError(404, "User not found");
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    user.deleteOtpHash = hashOtp(otp);
    user.deleteOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendAccountDeleteOtp(user.email, user.name, otp);

    res.status(200).json({
      message: "A 6-digit deletion confirmation code has been sent to your email",
    });
  } catch (error) {
    next(error);
  }
}

/** Step 2: Verify OTP and HARD DELETE user + ALL associated MongoDB & Cloudinary data */
export async function confirmDeleteAccount(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = deleteAccountSchema.parse(req.body);
    const user = await User.findById(req.userId).select(
      "+deleteOtpHash +deleteOtpExpiresAt"
    );

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    if (
      !user.deleteOtpHash ||
      !user.deleteOtpExpiresAt ||
      user.deleteOtpExpiresAt.getTime() < Date.now()
    ) {
      throw new HttpError(400, "Deletion code expired. Please request a new one.");
    }

    if (user.deleteOtpHash !== hashOtp(data.otp)) {
      throw new HttpError(400, "Invalid deletion code");
    }

    const userId = user._id;
    const [exercises, dailyLogs, foods, recipes] = await Promise.all([
      Exercise.find({ userId }),
      DailyLog.find({ userId }),
      FoodLog.find({ userId }),
      Recipe.find({ userId }),
    ]);

    const cloudinaryIds: string[] = [];
    if (user.avatarPublicId) cloudinaryIds.push(user.avatarPublicId);
    for (const ex of exercises) {
      for (const img of ex.images || []) {
        if (img.publicId) cloudinaryIds.push(img.publicId);
      }
    }
    const cloudinaryVideoIds: string[] = [];
    for (const log of dailyLogs) {
      for (const p of log.photos || []) {
        if (p.publicId) cloudinaryIds.push(p.publicId);
      }
      for (const v of log.videos || []) {
        if (v.publicId) cloudinaryVideoIds.push(v.publicId);
      }
    }
    for (const food of foods) {
      for (const img of food.images || []) {
        if (img.publicId) cloudinaryIds.push(img.publicId);
      }
    }
    for (const rec of recipes) {
      for (const img of rec.images || []) {
        if (img.publicId) cloudinaryIds.push(img.publicId);
      }
    }

    // Delete Cloudinary images & videos (best effort, ignores empty/missing)
    await Promise.all([
      ...cloudinaryIds.map((id) => deleteCloudinaryImage(id)),
      ...cloudinaryVideoIds.map((id) => deleteCloudinaryVideo(id)),
    ]);

    // Hard delete all documents across every collection
    await Promise.all([
      DailyLog.deleteMany({ userId }),
      Challenge.deleteMany({ userId }),
      Exercise.deleteMany({ userId }),
      FoodLog.deleteMany({ userId }),
      Recipe.deleteMany({ userId }),
      PendingRegistration.deleteMany({ email: user.email }),
      User.findByIdAndDelete(userId),
    ]);

    res.status(200).json({
      message: "Account and all associated data permanently deleted",
    });
  } catch (error) {
    next(error);
  }
}
