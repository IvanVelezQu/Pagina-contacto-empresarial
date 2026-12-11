import type { Env } from "../env";
import { jsonResponse } from "../utils/auth";

export const HERO_VIDEOS_KV_KEY = "hero_videos";

const VALID_ASPECT_RATIOS = [
  "16:9",
  "4:3",
  "3:2",
  "4:5",
  "9:16",
  "3:4",
  "2:3",
  "1:1",
] as const;

type AspectRatioOption = (typeof VALID_ASPECT_RATIOS)[number];

function isValidAspectRatio(value: unknown): value is AspectRatioOption {
  return (
    typeof value === "string" &&
    (VALID_ASPECT_RATIOS as readonly string[]).includes(value)
  );
}

interface StoredHeroVideo {
  id: string;
  title: string;
  videoUrl: string;
  posterUrl?: string;
  aspectRatio?: string;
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
    (v.posterUrl === undefined || typeof v.posterUrl === "string") &&
    (v.aspectRatio === undefined || typeof v.aspectRatio === "string")
  );
}

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
};

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    if (!env.HERO_VIDEOS_KV) {
      return jsonResponse({ ok: true, videos: [] }, 200, PUBLIC_CACHE_HEADERS);
    }

    const raw = await env.HERO_VIDEOS_KV.get(HERO_VIDEOS_KV_KEY);
    if (!raw) {
      return jsonResponse({ ok: true, videos: [] }, 200, PUBLIC_CACHE_HEADERS);
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return jsonResponse({ ok: true, videos: [] }, 200, PUBLIC_CACHE_HEADERS);
    }

    const videos = parsed
      .filter(isValidStoredVideo)
      .sort((a, b) => a.order - b.order)
      .map((video, index) => ({
        id: video.id,
        title: video.title,
        videoUrl: video.videoUrl,
        posterUrl: video.posterUrl ?? "",
        ...(isValidAspectRatio(video.aspectRatio)
          ? { aspectRatio: video.aspectRatio }
          : {}),
        order: index + 1,
      }));

    return jsonResponse({ ok: true, videos }, 200, PUBLIC_CACHE_HEADERS);
  } catch (error: unknown) {
    console.error("Error reading hero_videos from KV:", error);
    return jsonResponse({ ok: true, videos: [] }, 200);
  }
};
