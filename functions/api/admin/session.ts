import type { Env } from "../../env";
import { buildClearSessionCookie, jsonResponse, requireAdmin } from "../../utils/auth";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const session = await requireAdmin(request, env);
    if (!session) {
      return jsonResponse({ ok: false, authenticated: false, message: "No autenticado" }, 401);
    }

    return jsonResponse({ ok: true, authenticated: true, email: session.email }, 200);
  } catch (error: unknown) {
    console.error("Unhandled error in GET /api/admin/session:", error);
    return jsonResponse({ ok: false, authenticated: false, message: "No autenticado" }, 401);
  }
};

export const onRequestDelete: PagesFunction<Env> = async () => {
  return jsonResponse(
    { ok: true, message: "Sesión cerrada correctamente." },
    200,
    { "Set-Cookie": buildClearSessionCookie() },
  );
};
