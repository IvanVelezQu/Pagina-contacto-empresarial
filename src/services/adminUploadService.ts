export type AdminUploadKind =
  | "video"
  | "poster"
  | "about"
  | "service"
  | "brand"
  | "portfolio-image"
  | "portfolio-video";

export const MAX_VIDEO_BYTES = 95 * 1024 * 1024; // 95 MiB (~100 MB)
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_BRAND_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"];
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface AdminUploadResult {
  ok: boolean;
  url?: string;
  message?: string;
  status: number;
}

export function validateAdminFile(file: File, kind: AdminUploadKind): string | null {
  const isVideo = kind === "video" || kind === "portfolio-video";

  if (isVideo) {
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return "Formato de video no permitido. Solo se aceptan archivos MP4 o WebM.";
    }
    if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
      return "El video supera el límite máximo permitido de 100 MB (95 MiB).";
    }
    return null;
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Formato de imagen no permitido. Solo se aceptan PNG, WebP o JPG (SVG no permitido).";
  }

  const maxBytes = kind === "brand" ? MAX_BRAND_BYTES : MAX_IMAGE_BYTES;
  const maxLabel = kind === "brand" ? "5 MB" : "10 MB";
  if (file.size <= 0 || file.size > maxBytes) {
    return `La imagen supera el límite máximo permitido de ${maxLabel}.`;
  }

  return null;
}

export async function uploadAdminMedia(
  file: File,
  kind: AdminUploadKind,
): Promise<AdminUploadResult> {
  const validationError = validateAdminFile(file, kind);
  if (validationError) {
    return {
      ok: false,
      message: validationError,
      status: 400,
    };
  }

  try {
    const response = await fetch("/api/admin/upload", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": file.type,
        "X-File-Kind": kind,
        "X-File-Name": encodeURIComponent(file.name),
        Accept: "application/json",
      },
      body: file,
    });

    const parsed = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      url?: string;
      message?: string;
    };

    return {
      ok: response.ok && Boolean(parsed.ok && parsed.url),
      url: parsed.url,
      message: parsed.message,
      status: response.status,
    };
  } catch {
    return {
      ok: false,
      message: "Error de red al subir el archivo. Verifica tu conexión e inténtalo de nuevo.",
      status: 0,
    };
  }
}

export function generateItemId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Extrae automáticamente una imagen de portada ligera (WebP, máx. 720 px)
 * desde un archivo de video local antes o después de subirlo, para acelerar
 * el primer fotograma (LCP) y evitar descargas innecesarias en móviles.
 */
export async function extractVideoPosterFile(videoFile: File): Promise<File | null> {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return null;
  }

  const objectUrl = URL.createObjectURL(videoFile);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timeoutId = window.setTimeout(() => reject(new Error("timeout")), 5000);

      const cleanup = () => {
        window.clearTimeout(timeoutId);
        video.onloadeddata = null;
        video.onseeked = null;
        video.onerror = null;
      };

      video.onerror = () => {
        cleanup();
        reject(new Error("video-error"));
      };

      video.onloadeddata = () => {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 0.3
            ? Math.min(0.25, video.duration * 0.1)
            : 0;

        if (targetTime > 0) {
          video.onseeked = () => {
            cleanup();
            resolve();
          };
          try {
            video.currentTime = targetTime;
          } catch {
            cleanup();
            resolve();
          }
        } else {
          cleanup();
          resolve();
        }
      };
    });

    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    if (!srcW || !srcH) {
      return null;
    }

    const maxSide = 720;
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.drawImage(video, 0, 0, width, height);

    const toBlob = (mime: string, quality: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

    let blob = await toBlob("image/webp", 0.8);
    let ext = "webp";
    let mime = "image/webp";

    if (!blob || blob.type !== "image/webp") {
      blob = await toBlob("image/jpeg", 0.82);
      ext = "jpg";
      mime = "image/jpeg";
    }

    if (!blob || blob.size === 0 || blob.size > MAX_IMAGE_BYTES) {
      return null;
    }

    const baseName = videoFile.name.replace(/\.[^.]+$/, "") || "video";
    return new File([blob], `${baseName}-poster.${ext}`, { type: mime });
  } catch {
    return null;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}
