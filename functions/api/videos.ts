import type { Env } from "../env";
import { jsonResponse } from "../utils/auth";

export const HERO_VIDEOS_KV_KEY = "hero_videos";

interface StoredHeroVideo {
  id: string;
  title: string;
  videoUrl: string;
  posterUrl?: string;
  order: number;
}

function isValidStoredVideo(item: unknown): item is StoredHeroVideo {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return false;
  }
  const v = item as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    v.id.trim().length > 0 &&
    typeof v.title === "string" &&
    v.title.trim().length > 0 &&
    typeof v.videoUrl === "string" &&
    v.videoUrl.trim().length > 0 &&
    typeof v.order === "number" &&
    Number.isFinite(v.order) &&
    (v.posterUrl === undefined || typeof v.posterUrl === "string")
  );
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    if (!env.HERO_VIDEOS_KV) {
      return jsonResponse({ ok: true, videos: [] }, 200);
    }

    const raw = await env.HERO_VIDEOS_KV.get(HERO_VIDEOS_KV_KEY);
    if (!raw) {
      return jsonResponse({ ok: true, videos: [] }, 200);
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return jsonResponse({ ok: true, videos: [] }, 200);
    }

    const videos = parsed
      .filter(isValidStoredVideo)
      .sort((a, b) => a.order - b.order)
      .map((video, index) => ({
        id: video.id,
        title: video.title,
        videoUrl: video.videoUrl,
        posterUrl: video.posterUrl ?? "",
        order: index + 1,
      }));

    return jsonResponse({ ok: true, videos }, 200);
  } catch (error: unknown) {
    console.error("Error reading hero_videos from KV:", error);
    return jsonResponse({ ok: true, videos: [] }, 200);
  }
};
