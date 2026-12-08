import type { Env } from "../env";

/**
 * Extrae recursivamente las claves de objetos de R2 contenidas en cualquier
 * estructura JSON que coincidan con el dominio público `R2_PUBLIC_URL`.
 */
export function extractR2KeysFromValue(value: unknown, r2PublicUrl: string): Set<string> {
  const keys = new Set<string>();
  const normalizedBase = r2PublicUrl.trim().replace(/\/+$/, "");
  if (!normalizedBase) {
    return keys;
  }

  const prefix = `${normalizedBase}/`;

  const visit = (node: unknown) => {
    if (typeof node === "string") {
      const trimmed = node.trim();
      if (trimmed.startsWith(prefix)) {
        const rawKey = trimmed.slice(prefix.length).split(/[?#]/)[0];
        if (rawKey && !rawKey.includes("..")) {
          keys.add(rawKey);
        }
      }
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
      return;
    }

    if (node && typeof node === "object") {
      for (const propValue of Object.values(node as Record<string, unknown>)) {
        visit(propValue);
      }
    }
  };

  visit(value);
  return keys;
}

/**
 * Elimina de R2 los archivos que dejaron de estar referenciados al guardar
 * una clave de KV, verificando previamente que tampoco estén en uso en la otra clave.
 * Nunca lanza excepciones para no interrumpir la respuesta de guardado.
 */
export async function cleanupRemovedR2Objects(
  env: Pick<Env, "MEDIA_BUCKET" | "R2_PUBLIC_URL" | "HERO_VIDEOS_KV">,
  previousData: unknown,
  nextData: unknown,
  otherKvKey: string,
): Promise<void> {
  if (!env.MEDIA_BUCKET || !env.R2_PUBLIC_URL || !previousData) {
    return;
  }

  try {
    const prevKeys = extractR2KeysFromValue(previousData, env.R2_PUBLIC_URL);
    if (prevKeys.size === 0) {
      return;
    }

    const nextKeys = extractR2KeysFromValue(nextData, env.R2_PUBLIC_URL);
    const candidates = [...prevKeys].filter((key) => !nextKeys.has(key));
    if (candidates.length === 0) {
      return;
    }

    let otherKeys = new Set<string>();
    if (env.HERO_VIDEOS_KV && otherKvKey) {
      const otherRaw = await env.HERO_VIDEOS_KV.get(otherKvKey);
      if (otherRaw) {
        try {
          otherKeys = extractR2KeysFromValue(JSON.parse(otherRaw), env.R2_PUBLIC_URL);
        } catch {
          // Si falla el parseo de la otra clave, abortamos la limpieza por seguridad
          return;
        }
      }
    }

    const safeToDelete = candidates.filter((key) => !otherKeys.has(key));
    if (safeToDelete.length === 0) {
      return;
    }

    await Promise.allSettled(safeToDelete.map((key) => env.MEDIA_BUCKET.delete(key)));
  } catch (error: unknown) {
    console.error("Non-fatal error cleaning orphaned R2 objects:", error);
  }
}
