import type { ContactFormData } from "../schemas/contactSchema";

const DEFAULT_CONTACT_API_URL = "/api/contact";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface SendContactOptions {
  /** Token de verificación generado por Cloudflare Turnstile. */
  turnstileToken: string;
  timeoutMs?: number;
}

export interface ContactServiceSuccess {
  success: true;
  message: string;
}

export interface ContactServiceFailure {
  success: false;
  error: string;
  code: "TIMEOUT" | "NETWORK" | "HTTP" | "UNKNOWN";
}

export type ContactServiceResult = ContactServiceSuccess | ContactServiceFailure;

interface ApiContactResponse {
  ok?: boolean;
  message?: string;
}

function getHttpErrorMessage(status: number): string {
  if (status === 400 || status === 422) {
    return "Por favor, revisa los datos ingresados e inténtalo nuevamente.";
  }
  if (status === 403) {
    return "La verificación de seguridad falló o expiró. Por favor, complétala nuevamente.";
  }
  if (status === 413) {
    return "El mensaje excede el tamaño máximo permitido.";
  }
  if (status === 415) {
    return "Error en el formato de la solicitud. Inténtalo nuevamente.";
  }
  if (status === 429) {
    return "Has realizado demasiados envíos en poco tiempo. Espera unos minutos e inténtalo de nuevo.";
  }
  if (status >= 500) {
    return "El servicio de contacto no está disponible en este momento. Inténtalo nuevamente más tarde.";
  }
  return "No fue posible enviar tu propuesta en este momento. Por favor, inténtalo de nuevo.";
}

export async function sendContactMessage(
  data: ContactFormData,
  options: SendContactOptions,
): Promise<ContactServiceResult> {
  const endpoint = import.meta.env.VITE_CONTACT_API_URL || DEFAULT_CONTACT_API_URL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const payload = {
    name: data.name,
    email: data.email,
    brand: data.brand,
    message: data.message,
    companyWebsite: data.companyWebsite ?? "",
    acceptPrivacy: data.acceptPrivacy,
    turnstileToken: options.turnstileToken,
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        success: false,
        error: getHttpErrorMessage(response.status),
        code: "HTTP",
      };
    }

    let serverMessage = "¡Mensaje enviado! Me pondré en contacto pronto contigo.";
    try {
      const json = (await response.json()) as ApiContactResponse;
      if (json && typeof json.message === "string" && json.message.trim().length > 0) {
        serverMessage = json.message;
      }
    } catch {
      // Si la respuesta 2xx no incluye JSON, conservamos el mensaje de éxito por defecto
    }

    return {
      success: true,
      message: serverMessage,
    };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        success: false,
        error: "La solicitud tardó demasiado en responder. Por favor, inténtalo nuevamente.",
        code: "TIMEOUT",
      };
    }

    if (err instanceof TypeError) {
      return {
        success: false,
        error: "No se pudo conectar con el servidor. Verifica tu conexión a internet e inténtalo de nuevo.",
        code: "NETWORK",
      };
    }

    return {
      success: false,
      error: "Ocurrió un error inesperado al enviar tu propuesta. Por favor, inténtalo nuevamente.",
      code: "UNKNOWN",
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
