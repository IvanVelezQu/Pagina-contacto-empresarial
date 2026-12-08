# Sitio Web Empresarial y Panel CMS — `aleja_econsciente`

Sitio web corporativo, portafolio interactivo, formulario de propuestas comerciales y panel autoadministrable (CMS ligero) para la creadora de contenido ambiental **Aleja Econsciente**, desplegado sobre arquitectura *serverless* en **Cloudflare**.

- **Producción:** https://alejaeconsciente.com (https://www.alejaeconsciente.com)
- **CDN Multimedia (R2):** https://media.alejaeconsciente.com
- **Repositorio:** `Pagina-contacto-empresarial`

---

## 1. Arquitectura General

El proyecto funciona como una **SPA en React** servida desde el borde (CDN) de Cloudflare Pages, complementada por **Cloudflare Pages Functions** para lógica de servidor (correo, autenticación, lectura/escritura en KV, limpieza automática y *streaming* a R2). Toda la arquitectura opera dentro de la capa gratuita de Cloudflare y Resend (costo operativo esperado: **\$0 USD/mes**, excepto la renovación anual del dominio).

```text
                       ┌──────────────────────────────────────┐
                       │         Navegador del Usuario        │
                       │ (Sitio Público / Panel /estudio-aleja)
                       └──────────────────┬───────────────────┘
                                          │ HTTPS (SSL Full Strict + DNSSEC)
                                          ▼
                       ┌──────────────────────────────────────┐
                       │      Cloudflare Edge (DNS + WAF)     │
                       │  • Rate Limiting en /api/contact     │
                       │    y /api/admin/login                │
                       │  • Web Analytics (sin cookies)       │
                       └──────────┬────────────────┬──────────┘
                                  │                │
         ┌────────────────────────▼──┐         ┌───▼─────────────────────────┐
         │   Cloudflare Pages (SPA)  │         │   Cloudflare Pages Functions│
         │   React 18 + Vite 6       │         │   (functions/api/*)         │
         │   public/_headers (CSP)   │         └───┬──────┬──────┬──────┬────┘
         └───────────────────────────┘             │      │      │      │
                                                   │      │      │      │
          ┌────────────────────────────────────────┘      │      │      └──────────────────────┐
          ▼                                               ▼      ▼                             ▼
┌───────────────────┐                           ┌──────────────┐ ┌────────────────┐  ┌──────────────────┐
│  Cloudflare KV    │                           │Cloudflare R2 │ │   Turnstile    │  │      Resend      │
│ (HERO_VIDEOS_KV)  │                           │(MEDIA_BUCKET)│ │  (siteverify)  │  │ (Envío de correo)│
│ • hero_videos     │                           │ aleja-media  │ │ Antispam server│  │ contacto@aleja.. │
│ • site_content    │                           │ (immutable)  │ └────────────────┘  └──────────────────┘
└───────────────────┘                           └──────┬───────┘
                                                       │ Egress gratuito
                                                       ▼
                                         https://media.alejaeconsciente.com
```

### Cómo fluyen los datos
1. **Contenido dinámico con caché edge:** Al cargar la web pública, `SiteContentContext` consulta `GET /api/content` y `HeroVideoCarousel` consulta `GET /api/videos` (ambos con `Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600`). Si una clave en KV aún no existe, el frontend aplica *merge* seguro con `defaultSiteContent.ts` y `HERO_VIDEOS`.
2. **Edición desde el CMS:** Lo que la administradora edita en `/estudio-aleja` **no modifica Git ni genera commits**; se guarda directamente en **Cloudflare KV** y **Cloudflare R2** (con `Cache-Control: public, max-age=31536000, immutable` y portada WebP generada automáticamente al subir videos). Al reemplazar o quitar archivos, los objetos huérfanos en R2 que ya no estén referenciados se limpian automáticamente.
3. **Formulario de contacto:** El bloque del formulario (`ContactForm`, `zod`, `react-hook-form` y `Turnstile`) se carga bajo demanda (`React.lazy` + `IntersectionObserver`). Valida con **Zod** + **Turnstile** + aceptación de privacidad (**Ley 1581 de 2012**). El servidor (`functions/api/contact.ts`) revalida todo y despacha el correo vía **Resend**.

---

## 2. Stack Tecnológico

| Capa | Tecnologías / Servicios | Propósito |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v4, Lucide | Interfaz pública modular, carrusel optimizado con Lightbox y panel CMS con code-splitting. |
| **Validación** | Zod + React Hook Form | Integridad de formularios, payloads del CMS y validación estricta de URLs HTTPS. |
| **Backend Serverless** | Cloudflare Pages Functions (Workers runtime) | Endpoints `/api/*`, validación Turnstile, sesión HMAC, *streaming* y limpieza en R2. |
| **Base de datos (Config)** | Cloudflare KV (`HERO_VIDEOS_KV`) | Persistencia en JSON de videos del Hero (`hero_videos`) y contenido editable (`site_content`). |
| **Almacenamiento Media** | Cloudflare R2 (`MEDIA_BUCKET` / `aleja-media`) | Videos MP4/WebM y fotografías/logos servidos con caché inmutable y egress gratuito. |
| **Correo Transaccional** | Resend + Cloudflare Email Routing | Envío autenticado desde `contacto@alejaeconsciente.com`. |
| **Seguridad y Analíticas** | Cloudflare Turnstile, WAF Rate Limiting, Web Crypto API, Cloudflare Web Analytics | Antispam, control de fuerza bruta, cookies firmadas y métricas sin cookies. |

---

## 3. Estructura del Repositorio

```text
Pagina-contacto-empresarial/
├── functions/
│   ├── env.d.ts                        # Tipos de bindings y secretos de Cloudflare Pages
│   ├── tsconfig.json                   # TypeScript específico para Cloudflare Workers
│   ├── utils/
│   │   ├── auth.ts                     # Sesiones HMAC-SHA256, timingSafeEqual, cookies HttpOnly
│   │   └── r2Cleanup.ts                # Limpieza segura de archivos huérfanos en R2
│   └── api/
│       ├── contact.ts                  # POST: valida Zod + Ley 1581 + Turnstile y envía vía Resend
│       ├── content.ts                  # GET: entrega `site_content` desde KV (edge-cached)
│       ├── videos.ts                   # GET: entrega `hero_videos` desde KV (edge-cached)
│       └── admin/
│           ├── login.ts                # POST: autentica credenciales y emite cookie firmada
│           ├── session.ts              # GET: verifica sesión activa / DELETE: cierra sesión
│           ├── videos.ts               # PUT: actualiza `hero_videos` en KV y limpia R2
│           ├── content.ts              # PUT: valida con Zod, guarda `site_content` y limpia R2
│           └── upload.ts               # POST: streaming binario directo a R2 (hasta 95 MiB, inmutable)
├── public/
│   ├── _headers                        # Cabeceras HTTP de seguridad (CSP, HSTS) y caché de activos
│   ├── favicon.svg                     # Ícono vectorial de marca
│   ├── og-image.jpg                    # Tarjeta Open Graph (1200x630) para WhatsApp / LinkedIn
│   ├── robots.txt                      # Reglas de rastreo (bloquea /estudio-aleja y /api/)
│   ├── sitemap.xml                     # Mapa del sitio apuntando a https://alejaeconsciente.com/
│   └── videos/                         # Videos locales de respaldo (01.mp4, 02.mp4, 03.mp4)
├── src/
│   ├── main.tsx                        # Punto de entrada con React StrictMode
│   ├── app/
│   │   └── App.tsx                     # Orquestador de rutas (/, /portafolio, /estudio-aleja) con lazy loading
│   ├── components/
│   │   ├── ContactForm.tsx             # Formulario diferido (Zod + RHF + Turnstile + Ley 1581)
│   │   ├── HeroVideoCarousel.tsx       # Carrusel optimizado (1 video activo, IntersectionObserver, Modal audio)
│   │   ├── PortfolioVideoCard.tsx      # Fachada click-to-play para videos del portafolio
│   │   ├── PrivacyPolicyModal.tsx      # Modal de Política de Privacidad (Ley 1581 de 2012)
│   │   ├── SpotifyIcon.tsx             # Ícono SVG de Spotify
│   │   ├── sections/                   # Navbar, HeroSection, AboutSection, PortfolioSection, ServicesSection,
│   │   │                               # BrandsSection, BlogPodcastSection, ContactSection, Footer
│   │   └── admin/                      # HeroVideosTab, AboutTab, ServicesTab, BrandsTab, PortfolioTab,
│   │                                   # ContactBlogTab, AdminVideoPreview
│   ├── context/
│   │   └── SiteContentContext.tsx      # Carga inicial de `/api/content` y merge con valores por defecto
│   ├── data/
│   │   ├── brands.ts                   # Catálogo base de marcas colaboradoras
│   │   ├── defaultSiteContent.ts       # Textos base, fallbacks y generador de enlace WhatsApp
│   │   └── heroVideos.ts               # Cliente `/api/videos` y respaldo local
│   ├── hooks/
│   │   ├── useDebouncedValue.ts        # Debounce para vistas previas del CMS
│   │   └── useMediaPreferences.ts      # Detección de prefers-reduced-motion y ahorro de datos (saveData/2G)
│   ├── pages/
│   │   ├── AdminPage.tsx               # Panel CMS (/estudio-aleja), cargado con React.lazy
│   │   └── PortfolioPage.tsx           # Vista dedicada (/portafolio), cargada con React.lazy
│   ├── schemas/
│   │   └── contactSchema.ts            # Esquema Zod del formulario de contacto (incluye acceptPrivacy)
│   ├── services/
│   │   ├── adminUploadService.ts       # Validación, subida a R2 y extracción automática de portada WebP
│   │   └── contactService.ts           # Cliente HTTP hacia `/api/contact`
│   ├── styles/                         # index.css, tailwind.css y theme.css (tokens de marca)
│   ├── types/
│   │   └── siteContent.ts              # Interfaces TypeScript del modelo CMS
│   └── utils/
│       └── navigation.ts               # Helpers de scroll suave y validación de URLs
├── index.html                          # Metadatos SEO, canonical, preconnect Google Fonts, OG y Twitter
├── tsconfig.json                       # TypeScript estricto para frontend (`src/`)
├── vite.config.ts                      # Configuración Vite 6 + Tailwind v4 + manualChunks
├── .env.example                        # Plantilla de variables públicas de frontend
└── .dev.vars.example                   # Plantilla de secretos locales para Wrangler
```

---

## 4. Funcionalidades y Optimizaciones Clave

### Sitio Público (`https://alejaeconsciente.com`)
- **Hero con Carrusel Optimizado para Móviles y Lightbox con Audio:**
  - Espera la respuesta de `/api/videos` antes de asignar `src` para evitar descargas duplicadas.
  - Reproduce y decodifica **estrictamente 1 video activo** a la vez; pausa todos los slides inactivos, pausa al salir del viewport (`IntersectionObserver`) o al ocultar la pestaña (`visibilitychange`), y respeta `prefers-reduced-motion` y modo ahorro de datos (`saveData`/2G).
  - Precarga únicamente metadatos del siguiente video cuando el actual ya comenzó a reproducirse.
  - Al hacer clic, pausa el carrusel y abre el **Lightbox** con audio activado, controles nativos y navegación por teclado/botones.
- **Portafolio vertical 9:16 con autoplay en viewport y Lightbox:**
  - Grilla de 3 columnas en escritorio con formato vertical `9:16` sin franjas laterales (`object-cover`).
  - Cada video del portafolio carga bajo demanda al acercarse al viewport (`rootMargin: 250px`), se reproduce automáticamente en silencio al quedar visible (`IntersectionObserver >= 55%`), se pausa al salir de pantalla o cambiar de pestaña y abre un **Lightbox con audio** al hacer clic.
- **Rendimiento de red y caché:**
  - *Code-splitting* de `AdminPage`, `PortfolioPage` y `ContactForm` (`zod` + `react-hook-form` + Turnstile).
  - Carga de Google Fonts mediante `<link rel="preconnect">` en `index.html`, imágenes con `loading="lazy"` y `decoding="async"`, y menú hamburguesa móvil en `Navbar`.
- **Cumplimiento Legal (Colombia):**
  - Modal de **Política de Privacidad (Ley 1581 de 2012)** accesible desde el formulario y el footer, con casilla obligatoria `acceptPrivacy` validada en cliente y servidor.

### Panel Administrador (`/estudio-aleja`)
- **Acceso oculto y no indexable:** Ruta privada `/estudio-aleja`, bloqueada en `public/robots.txt`, con `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`.
- **Subida por *Streaming* a R2 (`functions/api/admin/upload.ts`):**
  - *Stream* directo de `request.body` a `env.MEDIA_BUCKET.put(...)` con `Cache-Control: public, max-age=31536000, immutable`.
  - Límites: videos (`video/mp4`, `video/webm`) hasta **95 MiB (~100 MB)**; imágenes (`image/jpeg`, `image/png`, `image/webp`) hasta **10 MB** (**5 MB** para logos). `image/svg+xml` bloqueado por seguridad.
  - **Portada WebP automática:** Si se sube un video sin imagen de portada, el panel extrae un fotograma ligero en WebP (máx. 720 px) y lo sube automáticamente a R2.
  - **Limpieza automática de R2:** Al guardar cambios en `/api/admin/videos` o `/api/admin/content`, los archivos de R2 que dejaron de usarse en ambas claves de KV se eliminan automáticamente.

---

## 5. API Serverless (`functions/api/`)

| Método | Endpoint | Auth | Caché | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/contact` | Pública + Turnstile | `no-store` | Valida Zod + `acceptPrivacy` + Turnstile y envía vía Resend. |
| `GET` | `/api/videos` | Pública | Edge 60s / SWR | Lee `hero_videos` desde `HERO_VIDEOS_KV`. |
| `GET` | `/api/content` | Pública | Edge 60s / SWR | Lee `site_content` desde `HERO_VIDEOS_KV`. |
| `POST` | `/api/admin/login` | Pública (WAF) | `no-store` | Autentica credenciales y establece cookie `HttpOnly` HMAC-SHA256. |
| `GET` | `/api/admin/session` | Sesión | `no-store` | Confirma si el navegador tiene sesión vigente. |
| `DELETE` | `/api/admin/session` | Sesión | `no-store` | Invalida/limpia la cookie de sesión administrativa. |
| `PUT` | `/api/admin/videos` | `requireAdmin` | `no-store` | Guarda `hero_videos` en KV y limpia objetos huérfanos en R2. |
| `PUT` | `/api/admin/content` | `requireAdmin` | `no-store` | Valida con Zod (URLs `https://`), guarda `site_content` y limpia R2. |
| `POST` | `/api/admin/upload` | `requireAdmin` | `no-store` | Sube archivos por *streaming* directo a R2 con caché inmutable. |

---

## 6. Infraestructura en Cloudflare y Resend

### Distribución de Dominios y DNS
| Dominio / Registro | Tipo | Destino / Servicio | Propósito |
| :--- | :--- | :--- | :--- |
| `alejaeconsciente.com` | Custom Domain | Cloudflare Pages | Sitio web principal (canónico). |
| `www.alejaeconsciente.com` | Custom Domain | Cloudflare Pages | Acceso con `www` (se recomienda regla 301 hacia raíz). |
| `media.alejaeconsciente.com` | Custom Domain | Cloudflare R2 (`aleja-media`) | Entrega de videos e imágenes vía CDN. |
| `send`, `rsend`, `resend._domainkey` | CNAME / TXT | Resend (Solo DNS) | Autenticación SPF y DKIM para envío de correos. |
| `_dmarc` | TXT | `v=DMARC1; p=quarantine;` | Protección contra suplantación del dominio. |
| `contacto@alejaeconsciente.com` | Email Routing | Reenvío a Gmail | Recepción de respuestas directas sin pagar buzón. |

### Reglas de Seguridad Activas
- **SSL/TLS:** Modo **Completo (estricto)** + **Usar siempre HTTPS** + **DNSSEC**.
- **WAF Rate Limiting (Regla gratuita):** Bloquea tras **3 solicitudes en 10 segundos** por IP en `POST /api/contact` y `POST /api/admin/login`.

---

## 7. Variables de Entorno y Bindings

> **Importante en Cloudflare Pages:** Las variables y bindings se configuran por separado para **Producción (`main`)** y **Vista previa (`Preview`)**. Tras editar cualquier variable en Cloudflare, ejecuta **Reintentar implementación**.

- **Bindings:** `HERO_VIDEOS_KV` (KV) y `MEDIA_BUCKET` (R2 `aleja-media`).
- **Frontend (`.env`):** `VITE_TURNSTILE_SITE_KEY`, `VITE_WHATSAPP_NUMBER`.
- **Backend (`.dev.vars`):** `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `R2_PUBLIC_URL`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`.

---

## 8. Desarrollo Local y Validación

```bash
git clone https://github.com/IvanVelezQu/Pagina-contacto-empresarial.git
cd Pagina-contacto-empresarial
npm install
```

1. Copia `.env.example` a `.env` y `.dev.vars.example` a `.dev.vars`.
2. Para probar **Turnstile en `localhost`**:
   - `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`
   - `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`

### Comandos principales
```bash
npm run dev        # Servidor de desarrollo Vite (HMR)
npm run typecheck  # Verifica tipos en frontend (src/) y backend (functions/)
npm run build      # Compila bundle optimizado en dist/
npx wrangler pages dev dist --kv HERO_VIDEOS_KV --r2 MEDIA_BUCKET
```

---

## 9. Mapa Rápido de Mantenimiento

| Qué quieres cambiar | Dónde hacerlo |
| :--- | :--- |
| Videos, fotos, logos, servicios, portafolio, WhatsApp, redes o Spotify | Directamente en `https://alejaeconsciente.com/estudio-aleja` |
| Límites o formatos de subida | `src/services/adminUploadService.ts` y `functions/api/admin/upload.ts` |
| Campos del formulario de contacto | `src/schemas/contactSchema.ts`, `src/components/ContactForm.tsx`, `src/services/contactService.ts` y `functions/api/contact.ts` |
| Tarjeta Open Graph (WhatsApp / LinkedIn) | `public/og-image.jpg` (`1200x630 px`) y `index.html` |
| Optimizar un video pesado | Exportar en **MP4 H.264 (8-bit)**, **720p a 30 FPS**, idealmente **< 15–20 MB**, con `-movflags +faststart` y subirlo en `/estudio-aleja` |

---

## 10. Costos y Mantenimiento Preventivo

- **Facturación esperada:** **\$0 USD/mes** dentro de la capa gratuita de Cloudflare R2 (< 10 GB almacenamiento, egress ilimitado gratuito), Cloudflare Pages/KV y Resend (hasta 3.000 correos/mes).
- **Único cobro recurrente:** Renovación anual del dominio `alejaeconsciente.com`.
- **Higiene de R2:** El backend elimina automáticamente objetos reemplazados al guardar cambios en el CMS; conviene mantener una alerta de presupuesto (*Budget Alert*) en \$1 USD en Cloudflare.
