import { z } from "zod";
import type { Env } from "../../env";
import {
  buildSessionCookie,
  createSessionToken,
  jsonResponse,
  verifyAdminCredentials,
} from "../../utils/auth";

const MAX_LOGIN_BODY_BYTES = 4 * 1024; // 4 KB

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const contentType = request.headers.get("Content-Type") ?? "";
    const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
    if (mediaType !== "application/json") {
      return jsonResponse(
        { ok: false, message: "Tipo de contenido no soportado. Se requiere application/json." },
        415,
      );
    }

    const rawBuffer = await request.arrayBuffer();
    if (rawBuffer.byteLength > MAX_LOGIN_BODY_BYTES) {
      return jsonResponse({ ok: false, message: "Solicitud demasiado grande." }, 413);
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(
        new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(rawBuffer),
      );
    } catch {
      return jsonResponse({ ok: false, message: "Credenciales inválidas" }, 401);
    }

    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonResponse({ ok: false, message: "Credenciales inválidas" }, 401);
    }

    if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
      console.error("Missing ADMIN_EMAIL, ADMIN_PASSWORD or ADMIN_SESSION_SECRET in environment.");
      return jsonResponse(
        { ok: false, message: "El acceso administrador no está configurado en este entorno." },
        500,
      );
    }

    const isValid = await verifyAdminCredentials(parsed.data.email, parsed.data.password, env);
    if (!isValid) {
      return jsonResponse({ ok: false, message: "Credenciales inválidas" }, 401);
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const token = await createSessionToken(normalizedEmail, env.ADMIN_SESSION_SECRET);

    return jsonResponse(
      { ok: true, email: normalizedEmail },
      200,
      { "Set-Cookie": buildSessionCookie(token) },
    );
  } catch (error: unknown) {
    console.error("Unhandled error in /api/admin/login:", error);
    return jsonResponse(
      { ok: false, message: "No fue posible iniciar sesión en este momento." },
      500,
    );
  }
};
