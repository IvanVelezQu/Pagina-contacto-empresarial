export interface Env {
  // Contacto y seguridad
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  CONTACT_TO_EMAIL: string;
  CONTACT_FROM_EMAIL: string;

  // Panel administrador, Cloudflare KV y Cloudflare R2
  HERO_VIDEOS_KV: KVNamespace;
  MEDIA_BUCKET: R2Bucket;
  R2_PUBLIC_URL: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  ADMIN_SESSION_SECRET: string;
}
