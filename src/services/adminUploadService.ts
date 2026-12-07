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
