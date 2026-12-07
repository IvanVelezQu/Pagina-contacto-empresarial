import { z } from "zod";

export interface Env {
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  CONTACT_TO_EMAIL: string;
  CONTACT_FROM_EMAIL: string;
}

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

const MAX_BODY_BYTES = 10 * 1024; // 10 KB
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";

const serverContactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().min(1).max(254).email(),
  brand: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10).max(2000),
  companyWebsite: z.string().max(0).optional(),
  turnstileToken: z.string().trim().min(1).max(2048),
});

function jsonResponse(ok: boolean, message: string, status: number): Response {
  return new Response(JSON.stringify({ ok, message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderText(str: string): string {
  return str.replace(/[\r\n]+/g, " ").trim();
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    // 1. Validar Content-Type (application/json)
    const contentType = request.headers.get("Content-Type") ?? "";
    const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
    if (mediaType !== "application/json") {
      return jsonResponse(
        false,
        "Tipo de contenido no soportado. Se requiere application/json.",
        415,
      );
    }

    // 2. Validar tamaño máximo del cuerpo (10 KB)
    const contentLengthHeader = request.headers.get("Content-Length");
    if (contentLengthHeader !== null) {
      const declaredLength = Number(contentLengthHeader);
      if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
        return jsonResponse(
          false,
          "El tamaño de la solicitud excede el límite permitido.",
          413,
        );
      }
    }

    const rawBuffer = await request.arrayBuffer();
    if (rawBuffer.byteLength > MAX_BODY_BYTES) {
      return jsonResponse(
        false,
        "El tamaño de la solicitud excede el límite permitido.",
        413,
      );
    }

    let rawBody: unknown;
    try {
      const rawText = new TextDecoder("utf-8", { fatal: true }).decode(rawBuffer);
      rawBody = JSON.parse(rawText);
    } catch {
      return jsonResponse(false, "El cuerpo de la solicitud no es un JSON válido.", 400);
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return jsonResponse(false, "El formato de los datos enviados no es válido.", 400);
    }

    const bodyRecord = rawBody as Record<string, unknown>;

    // 3. Honeypot en servidor: simular éxito silencioso sin llamar servicios externos
    if (
      typeof bodyRecord.companyWebsite === "string" &&
      bodyRecord.companyWebsite.trim().length > 0
    ) {
      return jsonResponse(true, "¡Mensaje enviado con éxito! Me pondré en contacto pronto.", 200);
    }

    // 4. Validación espejo con Zod + exigencia de turnstileToken
    const parsed = serverContactSchema.safeParse(bodyRecord);
    if (!parsed.success) {
      return jsonResponse(
        false,
        "Por favor, revisa los datos ingresados e inténtalo nuevamente.",
        400,
      );
    }

    const { name, email, brand, message, turnstileToken } = parsed.data;

    // Verificar configuración del entorno del servidor
    if (
      !env.RESEND_API_KEY ||
      !env.TURNSTILE_SECRET_KEY ||
      !env.CONTACT_TO_EMAIL ||
      !env.CONTACT_FROM_EMAIL
    ) {
      console.error("Missing required Cloudflare Pages environment variables for /api/contact.");
      return jsonResponse(
        false,
        "El servicio de contacto no está disponible en este momento.",
        500,
      );
    }

    // 5. Verificar Cloudflare Turnstile
    const remoteIp = request.headers.get("CF-Connecting-IP") ?? undefined;
    const turnstilePayload: Record<string, string> = {
      secret: env.TURNSTILE_SECRET_KEY,
      response: turnstileToken,
    };
    if (remoteIp) {
      turnstilePayload.remoteip = remoteIp;
    }

    const turnstileResponse = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(turnstilePayload),
    });

    if (!turnstileResponse.ok) {
      console.error(
        "Turnstile verification HTTP error:",
        turnstileResponse.status,
        await turnstileResponse.text(),
      );
      return jsonResponse(
        false,
        "No fue posible validar la verificación de seguridad. Inténtalo nuevamente.",
        500,
      );
    }

    const turnstileResult = (await turnstileResponse.json()) as TurnstileVerifyResponse;
    if (!turnstileResult.success) {
      console.error("Turnstile verification rejected:", turnstileResult["error-codes"]);
      return jsonResponse(
        false,
        "La verificación de seguridad falló. Por favor, inténtalo nuevamente.",
        403,
      );
    }

    // 6. Sanitizar campos y enviar correo mediante Resend
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeBrand = escapeHtml(brand);
    const safeMessageHtml = escapeHtml(message).replace(/\r?\n/g, "<br />");

    const subject = `Nueva propuesta comercial de ${sanitizeHeaderText(brand)} (${sanitizeHeaderText(name)})`;

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; color: #4a3728; line-height: 1.6;">
        <h2 style="margin-bottom: 16px;">Nueva propuesta desde la página de contacto</h2>
        <p><strong>Nombre:</strong> ${safeName}</p>
        <p><strong>Email profesional:</strong> ${safeEmail}</p>
        <p><strong>Marca / Empresa:</strong> ${safeBrand}</p>
        <hr style="border: none; border-top: 1px solid #e5e0d5; margin: 16px 0;" />
        <p><strong>Mensaje del proyecto:</strong></p>
        <p>${safeMessageHtml}</p>
      </div>
    `.trim();

    const textBody = [
      "Nueva propuesta desde la página de contacto",
      "",
      `Nombre: ${name}`,
      `Email profesional: ${email}`,
      `Marca / Empresa: ${brand}`,
      "",
      "Mensaje del proyecto:",
      message,
    ].join("\n");

    const resendResponse = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [env.CONTACT_TO_EMAIL],
        reply_to: email,
        subject,
        html: htmlBody,
        text: textBody,
      }),
    });

    if (!resendResponse.ok) {
      console.error(
        "Resend API error:",
        resendResponse.status,
        await resendResponse.text(),
      );
      return jsonResponse(
        false,
        "No fue posible enviar tu mensaje en este momento. Por favor, inténtalo más tarde.",
        500,
      );
    }

    return jsonResponse(
      true,
      "¡Mensaje enviado con éxito! Me pondré en contacto pronto.",
      200,
    );
  } catch (error: unknown) {
    console.error("Unhandled error in /api/contact:", error);
    return jsonResponse(
      false,
      "Ocurrió un error interno al procesar tu solicitud. Inténtalo nuevamente más tarde.",
      500,
    );
  }
};
