import type { Env } from "../env";
import { jsonResponse } from "../utils/auth";

export const SITE_CONTENT_KV_KEY = "site_content";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    if (!env.HERO_VIDEOS_KV) {
      return jsonResponse({ ok: true, content: null }, 200);
    }

    const raw = await env.HERO_VIDEOS_KV.get(SITE_CONTENT_KV_KEY);
    if (!raw) {
      return jsonResponse({ ok: true, content: null }, 200);
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ ok: true, content: null }, 200);
    }

    return jsonResponse({ ok: true, content: parsed }, 200);
  } catch (error: unknown) {
    console.error("Error reading site_content from KV:", error);
    return jsonResponse({ ok: true, content: null }, 200);
  }
};
