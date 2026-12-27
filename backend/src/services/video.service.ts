import { spawn } from "child_process";
import ffmpegPath from "ffmpeg-static";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { HttpError } from "../utils/httpError.js";

export interface VideoFrameInput {
  url: string;
  date: string;
  addedAt: string;
}

export interface RenderVideoOptions {
  frames: VideoFrameInput[];
  speedRate: number;
  title?: string;
}

function getFfmpegBinary(): string {
  if (!ffmpegPath || typeof ffmpegPath !== "string") {
    throw new HttpError(
      503,
      "FFmpeg binary is not available on the server. Ensure ffmpeg-static is installed."
    );
  }
  return ffmpegPath;
}

async function downloadFrame(url: string, destPath: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new HttpError(502, `Failed to fetch image frame (${response.status})`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destPath, buffer);
}

function escapeConcatPath(filePath: string): string {
  return filePath.replace(/\\/g, "/").replace(/'/g, "'\\''");
}

function runFfmpeg(binary: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(binary, args, { windowsHide: true });
    let stderr = "";
    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-600) || `FFmpeg exited with code ${code}`));
    });
  });
}

/**
 * Stitches ordered image frames into a Gallery-compatible H.264 MP4 video
 * where each image stays on screen for (1 / speedRate) seconds.
 * Returns { filePath, tempDir } — caller MUST delete tempDir after streaming.
 */
export async function renderTimelineVideo(
  options: RenderVideoOptions
): Promise<{ filePath: string; tempDir: string }> {
  const { frames, speedRate } = options;
  if (frames.length === 0) {
    throw new HttpError(400, "No photos selected for video export");
  }

  const binary = getFfmpegBinary();
  const clampedSpeed = Math.max(0.1, Math.min(10, speedRate));
  const durationPerFrame = Number((1 / clampedSpeed).toFixed(4));

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "pulsefit-vid-"));
  const concatFilePath = path.join(tempDir, "frames.txt");
  const outputPath = path.join(tempDir, "timeline.mp4");

  try {
    const localFiles: string[] = [];
    for (let i = 0; i < frames.length; i += 1) {
      const target = path.join(tempDir, `frame_${String(i).padStart(4, "0")}.jpg`);
      await downloadFrame(frames[i].url, target);
      localFiles.push(target);
    }

    // FFmpeg concat demuxer requires repeating the final file without a duration
    // so its display duration is honored properly.
    const lines: string[] = [];
    for (const file of localFiles) {
      lines.push(`file '${escapeConcatPath(file)}'`);
      lines.push(`duration ${durationPerFrame}`);
    }
    lines.push(`file '${escapeConcatPath(localFiles[localFiles.length - 1])}'`);
    await fs.writeFile(concatFilePath, lines.join("\n"), "utf8");

    const args = [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatFilePath,
      "-vf",
      "scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2:color=#090e1a,format=yuv420p",
      "-r",
      "30",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-movflags",
      "+faststart",
      outputPath,
    ];

    await runFfmpeg(binary, args);
    return { filePath: outputPath, tempDir };
  } catch (error) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    if (error instanceof HttpError) throw error;
    throw new HttpError(
      500,
      error instanceof Error ? `Video export failed: ${error.message}` : "Video export failed"
    );
  }
}
