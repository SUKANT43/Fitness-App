import { Router } from "express";
import {
  confirmDeleteAccount,
  forgotPassword,
  getMe,
  login,
  resetPassword,
  sendDeleteAccountOtp,
  sendRegisterOtp,
  updateProfile,
  verifyRegisterOtp,
  verifyResetOtp,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";

export const authRouter = Router();

authRouter.post("/register/send-otp", sendRegisterOtp);
authRouter.post("/register/verify", verifyRegisterOtp);
authRouter.post("/login", login);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/verify-reset-otp", verifyResetOtp);
authRouter.post("/reset-password", resetPassword);

authRouter.get("/me", requireAuth, getMe);
authRouter.patch("/profile", requireAuth, uploadImage.single("avatar"), updateProfile);
authRouter.post("/delete-account/send-otp", requireAuth, sendDeleteAccountOtp);
authRouter.delete("/delete-account", requireAuth, confirmDeleteAccount);
