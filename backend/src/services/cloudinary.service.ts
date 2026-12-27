import { cloudinary } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export interface UploadResult {
  url: string;
  publicId: string;
}

function ensureCloudinaryConfigured(): void {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new HttpError(
      503,
      "Cloudinary is not fully configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env"
    );
  }
}

export async function uploadImageBuffer(
  buffer: Buffer,
  folder: string
): Promise<UploadResult> {
  ensureCloudinaryConfigured();

  return new Promise<UploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `fitness-app/${folder}`,
        resource_type: "image",
        transformation: [{ width: 1280, height: 1280, crop: "limit", quality: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          reject(new HttpError(502, error?.message || "Failed to upload image to Cloudinary"));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function uploadVideoBuffer(
  buffer: Buffer,
  folder: string
): Promise<UploadResult> {
  ensureCloudinaryConfigured();

  return new Promise<UploadResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `fitness-app/${folder}`,
        resource_type: "video",
      },
      (error, result) => {
        if (error || !result) {
          reject(new HttpError(502, error?.message || "Failed to upload video to Cloudinary"));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!publicId || !env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.warn("Cloudinary image delete failed:", error);
  }
}

export async function deleteCloudinaryVideo(publicId: string): Promise<void> {
  if (!publicId || !env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
  } catch (error) {
    console.warn("Cloudinary video delete failed:", error);
  }
}
