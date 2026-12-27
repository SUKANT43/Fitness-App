import multer from "multer";
import { HttpError } from "../utils/httpError.js";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/3gpp",
  "video/x-matroska",
]);

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
      callback(new HttpError(400, "Only image files (JPEG, PNG, WebP, HEIC) are allowed"));
      return;
    }
    callback(null, true);
  },
});

export const uploadDailyMedia = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB per video
  },
  fileFilter: (_req, file, callback) => {
    const mime = file.mimetype.toLowerCase();
    if (file.fieldname === "videos") {
      if (!ALLOWED_VIDEO_MIME_TYPES.has(mime)) {
        callback(new HttpError(400, "Only video files (MP4, MOV, WebM, 3GP) are allowed"));
        return;
      }
      callback(null, true);
      return;
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      callback(new HttpError(400, "Only image files (JPEG, PNG, WebP, HEIC) are allowed"));
      return;
    }
    callback(null, true);
  },
});
