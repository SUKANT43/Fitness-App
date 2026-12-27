import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import { Platform } from "react-native";
import { ENV } from "../constants/env";
import {
  beginExternalActivity,
  endExternalActivity,
} from "../context/AppLockContext";
import type { PhotoGalleryItem } from "../types";
import { getStoredToken } from "./storage";

export interface ExportVideoOptions {
  challengeId: string;
  challengeName: string;
  frames: PhotoGalleryItem[];
  speedRate: number;
  startDate?: string;
  endDate?: string;
}

export interface ExportVideoResult {
  kind: "video" | "album";
  count: number;
  message: string;
}

function sanitizeFileName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "pulsefit"
  );
}

/** Browser-only Canvas + MediaRecorder exporter (works in BOTH web and local modes on Web) */
async function exportVideoInBrowser(options: ExportVideoOptions): Promise<ExportVideoResult> {
  const { frames, speedRate, challengeName } = options;
  const doc = (globalThis as unknown as {
    document?: {
      createElement: (tag: string) => unknown;
      body?: { appendChild: (n: unknown) => void; removeChild: (n: unknown) => void };
    };
  }).document;
  const win = globalThis as unknown as {
    Image: new () => {
      crossOrigin: string;
      onload: (() => void) | null;
      onerror: (() => void) | null;
      naturalWidth: number;
      naturalHeight: number;
      src: string;
    };
    MediaRecorder?: new (
      stream: unknown,
      opts?: { mimeType?: string }
    ) => {
      ondataavailable: ((e: { data: Blob }) => void) | null;
      onstop: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    URL?: {
      createObjectURL: (blob: Blob) => string;
      revokeObjectURL: (url: string) => void;
    };
  };

  if (!doc || !win.MediaRecorder || !win.URL) {
    throw new Error("Video recording is not supported in this browser.");
  }

  const canvas = doc.createElement("canvas") as {
    width: number;
    height: number;
    getContext: (t: string) => {
      fillStyle: string;
      fillRect: (x: number, y: number, w: number, h: number) => void;
      drawImage: (img: unknown, x: number, y: number, w: number, h: number) => void;
    } | null;
    captureStream: (fps: number) => unknown;
  };
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize canvas context.");

  const stream = canvas.captureStream(30);
  const recorder = new win.MediaRecorder(stream, { mimeType: "video/webm" });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  const intervalMs = Math.max(100, Math.round(1000 / Math.max(0.1, Math.min(10, speedRate))));
  recorder.start();

  for (const frame of frames) {
    const img = new win.Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = frame.photoUrl;
    });

    ctx.fillStyle = "#090e1a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = Math.min(
        canvas.width / img.naturalWidth,
        canvas.height / img.naturalHeight
      );
      const dw = img.naturalWidth * ratio;
      const dh = img.naturalHeight * ratio;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  recorder.stop();
  const blob = await done;
  const url = win.URL.createObjectURL(blob);
  const a = doc.createElement("a") as {
    href: string;
    download: string;
    click: () => void;
  };
  a.href = url;
  a.download = `${sanitizeFileName(challengeName)}-${speedRate}x.webm`;
  doc.body?.appendChild(a);
  a.click();
  doc.body?.removeChild(a);
  win.URL.revokeObjectURL(url);

  return {
    kind: "video",
    count: frames.length,
    message: `Downloaded ${frames.length} photos as a ${speedRate}× video.`,
  };
}

/** Saves an array of local URIs or a backend-rendered MP4 directly to device Gallery / Photos */
export async function exportTimelineToGallery(
  options: ExportVideoOptions
): Promise<ExportVideoResult> {
  const { challengeId, challengeName, frames, speedRate, startDate, endDate } = options;

  if (frames.length === 0) {
    throw new Error("Select at least one photo to export.");
  }

  if (Platform.OS === "web") {
    return exportVideoInBrowser(options);
  }

  beginExternalActivity();
  try {
    const permission = await MediaLibrary.requestPermissionsAsync(true);
    if (!permission.granted) {
      throw new Error("Please allow Photos / Gallery permission to save exports.");
    }

    // WEB MODE: ask Express + FFmpeg backend to stitch an H.264 MP4 at exact speedRate
    if (!ENV.isLocalMode) {
      const token = await getStoredToken();
      const baseUrl = ENV.apiUrl || "http://localhost:5000/api";
      const fileName = `${sanitizeFileName(challengeName)}-${speedRate}x-${Date.now()}.mp4`;
      const destUri = `${FileSystem.cacheDirectory}${fileName}`;

      const response = await fetch(`${baseUrl}/challenges/${challengeId}/export-video`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          speedRate,
          startDate,
          endDate,
          selectedUrls: frames.map((f) => f.photoUrl),
        }),
      });

      if (!response.ok) {
        let msg = `Video export failed (${response.status})`;
        try {
          const json = (await response.json()) as { message?: string };
          if (json.message) msg = json.message;
        } catch {
          // ignore non-json error body
        }
        throw new Error(msg);
      }

      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const b64 = globalThis.btoa(binary);

      await FileSystem.writeAsStringAsync(destUri, b64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const asset = await MediaLibrary.createAssetAsync(destUri);
      await MediaLibrary.createAlbumAsync("PulseFit", asset, false).catch(() => {});

      return {
        kind: "video",
        count: frames.length,
        message: `Saved ${speedRate}× MP4 video (${frames.length} photos) to your Gallery in the "PulseFit" album!`,
      };
    }

    // LOCAL OFFLINE MODE: save filtered & selected photos in exact chronological order to a dedicated album
    const albumName = `PulseFit - ${challengeName.slice(0, 32)}`;
    let savedCount = 0;
    let firstAlbumCreated = false;
    for (const frame of frames) {
      try {
        const asset = await MediaLibrary.createAssetAsync(frame.photoUrl);
        if (!firstAlbumCreated) {
          await MediaLibrary.createAlbumAsync(albumName, asset, false).catch(() => {});
          firstAlbumCreated = true;
        } else {
          const album = await MediaLibrary.getAlbumAsync(albumName);
          if (album) {
            await MediaLibrary.addAssetsToAlbumAsync([asset], album, false).catch(() => {});
          }
        }
        savedCount += 1;
      } catch {
        // skip unreadable individual URI
      }
    }

    if (savedCount === 0) {
      throw new Error("Could not save the selected photos to your Gallery.");
    }

    return {
      kind: "album",
      count: savedCount,
      message: `Saved ${savedCount} ordered photos (selected for ${speedRate}×) into Gallery album "${albumName}". Note: direct offline MP4 encoding is available in Web mode (via server FFmpeg) or in the browser.`,
    };
  } finally {
    endExternalActivity(2500);
  }
}
