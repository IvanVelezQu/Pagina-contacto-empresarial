# Sitio Web Empresarial y Panel CMS — `aleja_econsciente`

Sitio web corporativo, portafolio interactivo, formulario de propuestas comerciales y panel autoadministrable (CMS ligero) para la creadora de contenido ambiental **Aleja Econsciente**, desplegado sobre arquitectura *serverless* en **Cloudflare**.

- **Producción:** `https://alejaeconsciente.com` (`https://www.alejaeconsciente.com`)
- **CDN Multimedia (R2):** `https://media.alejaeconsciente.com`
- **Repositorio:** `Pagina-contacto-empresarial`

---

## 1. Arquitectura General

El proyecto funciona como una **SPA en React** servida desde el borde (CDN) de Cloudflare Pages, complementada por **Cloudflare Pages Functions** para lógica de servidor (correo, autenticación, lectura/escritura en KV y subida por *streaming* a R2). Toda la arquitectura opera dentro de la capa gratuita de Cloudflare y Resend (excepto la renovación anual del dominio).

```text
                       ┌──────────────────────────────────────┐
                       │         Navegador del Usuario        │
                       │  (Sitio Público / Panel /estudio-aleja)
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
│ • site_content    │                           │              │ └────────────────┘  └──────────────────┘
└───────────────────┘                           └──────┬───────┘
                                                       │ Egress gratuito
                                                       ▼
                                          [https://media.alejaeconsciente.com](https://media.alejaeconsciente.com)
```

### Cómo fluyen los datos
1. **Contenido dinámico:** Al cargar la web pública, `SiteContentContext` consulta `GET /api/content` y el Hero consulta los videos desde KV. Si una clave en KV aún no existe o le falta un campo, el frontend hace *merge* automático con `defaultSiteContent.ts` para evitar pantallas vacías.
2. **Edición desde el CMS:** Lo que la administradora edita en `/estudio-aleja` **no modifica Git ni genera commits**; se guarda directamente en **Cloudflare KV** (metadatos/textos) y **Cloudflare R2** (archivos multimedia), reflejándose de inmediato en producción.
3. **Formulario de contacto:** El cliente valida con **Zod** + **Turnstile** + aceptación de privacidad (Ley 1581). El servidor (`functions/api/contact.ts`) revalida el esquema Zod, verifica el token con Cloudflare `siteverify` y despacha el correo vía **Resend**.

---

## 2. Stack Tecnológico

| Capa | Tecnologías / Servicios | Propósito |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, shadcn/ui | Interfaz pública, modal de video y panel administrativo. |
| **Validación** | Zod (compartido en cliente y servidor) | Integridad de formularios, payloads del CMS y sanitización de URLs. |
| **Backend Serverless** | Cloudflare Pages Functions (Workers runtime) | Endpoints `/api/*`, validación Turnstile, sesión HMAC y *streaming* a R2. |
| **Base de datos (Config)** | Cloudflare KV (`HERO_VIDEOS_KV`) | Persistencia en JSON de videos del Hero y contenido editable del sitio. |
| **Almacenamiento Media** | Cloudflare R2 (`MEDIA_BUCKET` / `aleja-media`) | Videos MP4/WebM y fotografías/logos servidos sin costo de tráfico. |
| **Correo Transaccional** | Resend + Cloudflare Email Routing | Envío autenticado desde `contacto@alejaeconsciente.com` y recepción reenviada a Gmail. |
| **Seguridad y Analíticas** | Cloudflare Turnstile, WAF Rate Limiting, Web Crypto API, Cloudflare Web Analytics | Antispam, control de fuerza bruta, cookies firmadas y métricas sin cookies. |

---

## 3. Estructura del Repositorio

```text
Pagina-contacto-empresarial/
├── functions/
│   └── api/
│       ├── contact.ts             # POST: valida Zod + Turnstile + Ley 1581 y envía vía Resend
│       ├── content.ts             # GET: entrega JSON unificado (`site_content`) desde KV
│       ├── videos.ts              # GET: entrega lista de videos del carrusel (`hero_videos`)
│       └── admin/
│           ├── login.ts           # POST: valida credenciales y emite cookie firmada (HMAC-SHA256)
│           ├── logout.ts          # POST: limpia la cookie de sesión
│           ├── session.ts         # GET: verifica sesión activa del panel
│           ├── videos.ts          # PUT/POST: actualiza configuración de videos del Hero en KV
│           ├── content.ts         # PUT: valida con Zod y guarda `site_content` en KV
│           └── upload.ts          # POST: streaming binario directo a R2 (hasta 95 MiB)
├── public/
│   ├── _headers                   # Cabeceras HTTP de seguridad (CSP, X-Robots-Tag noindex en panel)
│   ├── favicon.svg                # Ícono de marca
│   ├── og-image.png               # Tarjeta Open Graph (1200x630) para WhatsApp / LinkedIn
│   ├── robots.txt                 # Reglas de rastreo (bloquea /estudio-aleja y /api/)
│   └── sitemap.xml                # Mapa del sitio apuntando a [https://alejaeconsciente.com/](https://alejaeconsciente.com/)
├── src/
│   ├── app/ (o App.tsx)           # Enrutamiento principal y secciones de la landing
│   ├── components/                # Navbar, Hero (+ Lightbox), About, Portfolio, Services, Brands,
│   │                              # Blog/Podcast, Contact, Footer, PrivacyPolicyModal
│   ├── context/
│   │   └── SiteContentContext.tsx # Carga inicial de `/api/content` y merge con valores por defecto
│   ├── data/
│   │   └── defaultSiteContent.ts  # Textos base, 14 marcas iniciales, 4 servicios y fallbacks
│   ├── pages/
│   │   └── AdminPage.tsx          # Panel privado (/estudio-aleja) organizado en pestañas
│   ├── schemas/
│   │   └── contactSchema.ts       # Esquema Zod del formulario de contacto
│   ├── services/                  # Clientes HTTP hacia `/api/*`
│   ├── styles/                    # Estilos globales y tema Tailwind / shadcn
│   └── types/
│       └── siteContent.ts         # Interfaces TypeScript del modelo CMS
├── index.html                     # Metadatos SEO, canonical, Open Graph y Twitter Cards
├── vite.config.ts                 # Configuración de compilación Vite
├── tsconfig.json                  # Configuración de TypeScript (React JSX + strict)
├── .env.example                   # Plantilla de variables públicas de frontend
└── .dev.vars.example              # Plantilla de secretos locales para Wrangler
```

---

## 4. Funcionalidades Clave

### Sitio Público (`https://alejaeconsciente.com`)
- **Hero con Carrusel Optimizado y Lightbox:**
  - Reproduce únicamente el video activo cuando la sección es visible (`IntersectionObserver` y `visibilityState`), pausando videos inactivos para mantener FPS estables y reducir uso de GPU/CPU.
  - Al hacer clic en un video, abre un **modal flotante (Lightbox)** con audio activado, controles nativos, navegación entre videos y pausa automática del carrusel de fondo.
- **Secciones Autogestionables:**
  - **Sobre mí:** Galería/retrato adaptable y párrafos editables.
  - **Portafolio:** Filtrado en 4 categorías (*Experiencias*, *Proyectos con impacto*, *Productos / Servicios*, *Fotografías*) con soporte para imagen y video.
  - **Servicios:** 4 tarjetas con fotografía de vista previa y textos editables.
  - **Marcas:** 14 marcas colaboradoras con soporte de logo transparente (PNG/WebP) y *fallback* tipográfico automático si una marca aún no tiene logo.
  - **Blog & Podcast:** Bloque de dos columnas con tarjeta para **Podcast en Spotify** (se activa automáticamente al guardar la URL en el panel) y tarjeta de **Blog en construcción**.
  - **Contacto y Footer:** Botón de WhatsApp con número y mensaje prellenado configurables, formulario seguro, enlace al modal de **Política de Privacidad (Ley 1581 de 2012)** y redes sociales (Instagram, LinkedIn y Spotify).

### Panel Administrador (`/estudio-aleja`)
- **Acceso oculto y no indexable:** No tiene enlaces en el Navbar ni en el Footer, no usa la ruta genérica `/admin`, está bloqueado en `public/robots.txt` y sirve `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`.
- **Autenticación sin base de datos de usuarios:** Valida contra `ADMIN_EMAIL` / `ADMIN_PASSWORD` y firma la sesión mediante **Web Crypto API (HMAC-SHA256)** usando `ADMIN_SESSION_SECRET`.
- **Subida por *Streaming* a R2 (`functions/api/admin/upload.ts`):**
  - En lugar de leer archivos en RAM con `request.formData()` (que causaría `Error 1102` al superar el límite de 128 MB de RAM del Worker), el navegador envía el binario directo en `request.body` con metadatos en cabeceras (`Content-Type`, `X-File-Kind`, `X-File-Name`, `Content-Length`) y la función hace *stream* directo a `env.MEDIA_BUCKET.put(...)`.
  - **Límites vigentes:** Videos (`video/mp4`, `video/webm`) hasta **95 MiB (~100 MB)**; imágenes (`image/jpeg`, `image/png`, `image/webp`) hasta **10 MB** (**5 MB** para logos). Los archivos `image/svg+xml` están bloqueados por seguridad (prevención de XSS).
  - **Organización automática en R2:** `hero/`, `about/`, `services/`, `brands/` y `portfolio/`.

---

## 5. API Serverless (`functions/api/`)

| Método | Endpoint | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/contact` | Pública + Turnstile | Valida datos y `acceptPrivacy` (Zod), verifica token con Turnstile `siteverify` y envía correo vía Resend. |
| `GET` | `/api/videos` | Pública | Lee la clave `hero_videos` desde `HERO_VIDEOS_KV`. |
| `GET` | `/api/content` | Pública | Lee la clave `site_content` desde `HERO_VIDEOS_KV` (retorna `null` si aún no se ha guardado nada). |
| `POST` | `/api/admin/login` | Pública (WAF) | Autentica credenciales y establece cookie `HttpOnly` firmada con HMAC-SHA256. |
| `POST` | `/api/admin/logout` | Sesión | Invalida la cookie de sesión administrativa. |
| `GET` | `/api/admin/session` | Sesión | Confirma si el navegador tiene una sesión vigente. |
| `PUT` | `/api/admin/videos` | `requireAdmin` | Guarda el listado y orden de videos del Hero en `HERO_VIDEOS_KV`. |
| `PUT` | `/api/admin/content` | `requireAdmin` | Valida el JSON completo con Zod (incluyendo protocolos seguros de URL) y persiste en `site_content`. |
| `POST` | `/api/admin/upload` | `requireAdmin` | Sube archivos por *streaming* directo a `MEDIA_BUCKET` y retorna su URL pública en `media.alejaeconsciente.com`. |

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
- **SSL/TLS:** Modo **Completo (estricto)** + **Usar siempre HTTPS** + **DNSSEC** activado.
- **Turnstile (`ContactoEmpresarial`):** Hostnames autorizados `alejaeconsciente.com`, `www.alejaeconsciente.com` y `pagina-contacto-empresarial.pages.dev`.
- **WAF Rate Limiting (Regla gratuita):**
  - Expresión: `(http.request.method eq "POST") and (http.request.uri.path eq "/api/contact" or http.request.uri.path eq "/api/admin/login")`
  - Acción: Bloquear tras **3 solicitudes en 10 segundos** por IP.
- **Cumplimiento Legal (Colombia):** Modal y casilla obligatoria `acceptPrivacy` conforme a la **Ley 1581 de 2012** validada en cliente y servidor.

---

## 7. Variables de Entorno y Bindings

> **Importante en Cloudflare Pages:** Las variables y enlaces (*Bindings*) se configuran por separado para **Producción (`main`)** y **Vista previa (`Preview`)**. Después de modificar cualquier variable en el panel de Cloudflare, es obligatorio ir a **Implementaciones > `...` > Reintentar implementación** para que los cambios surtan efecto.

### Bindings de Cloudflare Pages
- `HERO_VIDEOS_KV` → Namespace de **Cloudflare KV**.
- `MEDIA_BUCKET` → Bucket de **Cloudflare R2** (`aleja-media`).

### Variables de Frontend (`.env` en local / Variables de entorno en Pages)
| Variable | Descripción |
| :--- | :--- |
| `VITE_TURNSTILE_SITE_KEY` | Clave pública (*Site Key*) del widget de Turnstile. |
| `VITE_WHATSAPP_NUMBER` | Número de respaldo (código de país + dígitos) si aún no se configura en KV. |

### Secretos de Backend (`.dev.vars` en local / Secretos en Pages)
| Variable | Descripción |
| :--- | :--- |
| `ADMIN_EMAIL` | Correo autorizado para iniciar sesión en `/estudio-aleja`. |
| `ADMIN_PASSWORD` | Contraseña del panel administrativo. |
| `ADMIN_SESSION_SECRET` | Cadena aleatoria larga para firmar/verificar cookies HMAC-SHA256. |
| `R2_PUBLIC_URL` | URL pública base de R2 (`https://media.alejaeconsciente.com`). |
| `TURNSTILE_SECRET_KEY` | Clave secreta de Turnstile para la llamada `siteverify`. |
| `RESEND_API_KEY` | API Key de Resend. |
| `CONTACT_FROM_EMAIL` | Remitente verificado en Resend (`contacto@alejaeconsciente.com`). |
| `CONTACT_TO_EMAIL` | Buzón destino que recibe las propuestas (`alejaeconsciente@gmail.com`). |

---

## 8. Desarrollo Local y Pruebas

### Requisitos
- Node.js 18+ y npm.
- Wrangler (`npx wrangler`) para emular Pages Functions, KV y R2 en local (crea la carpeta ignorada `.wrangler/`).

### Instalación y configuración local
```bash
git clone [https://github.com/IvanVelezQu/Pagina-contacto-empresarial.git](https://github.com/IvanVelezQu/Pagina-contacto-empresarial.git)
cd Pagina-contacto-empresarial
npm install
```

1. Copia `.env.example` a `.env` y `.dev.vars.example` a `.dev.vars` (ambos están en `.gitignore` y nunca deben subirse al repo).
2. Para probar **Turnstile en `localhost`** sin alterar tu widget real, utiliza las claves oficiales de prueba de Cloudflare:
   - `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`
   - `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`

### Modos de ejecución
- **Solo interfaz (Hot Reload con Vite):**
  ```bash
  npm run dev
  ```
- **Entorno completo (Frontend compilado + APIs + KV/R2 locales + `_headers`):**
  ```bash
  npm run build
  npx wrangler pages dev dist --kv HERO_VIDEOS_KV --r2 MEDIA_BUCKET
  ```
  Disponible normalmente en `http://localhost:8788`.

### Validación de calidad antes de hacer commit
```bash
npx tsc --noEmit   # Verifica 0 errores de TypeScript
npm run build      # Verifica compilación de producción en dist/
npm audit          # Audita vulnerabilidades en dependencias
```

---

## 9. Flujo de Ramas en Git

- `main`: Rama de **Producción** (despliegue automático a `https://alejaeconsciente.com`).
- `develop`: Rama de integración previa a producción.
- `feat/*`, `fix/*`, `chore/*`: Ramas de trabajo que generan automáticamente una URL de **Vista previa** en Cloudflare Pages (`<rama>.pagina-contacto-empresarial.pages.dev`).

---

## 10. Mapa Rápido de Mantenimiento ("¿Dónde toco si quiero cambiar algo?")

| Qué quieres cambiar | Dónde hacerlo |
| :--- | :--- |
| Cambiar videos, fotos, logos, servicios, portafolio, WhatsApp, redes o link de Spotify | Directamente en `https://alejaeconsciente.com/estudio-aleja` (sin tocar código). |
| Cambiar el correo donde llegan las propuestas comerciales | Cloudflare Pages > **Variables y secretos (Producción)** > `CONTACT_TO_EMAIL` + **Reintentar implementación**. |
| Cambiar la contraseña del panel | Cloudflare Pages > **Variables y secretos (Producción)** > `ADMIN_PASSWORD` + **Reintentar implementación**. |
| Cambiar la ruta privada `/estudio-aleja` | `src/App.tsx` (o `src/app/App.tsx`), `src/pages/AdminPage.tsx`, `public/robots.txt` y `public/_headers`. |
| Agregar un nuevo campo al formulario de contacto | `src/schemas/contactSchema.ts`, componente de Contacto, `src/services/contactService.ts` y `functions/api/contact.ts`. |
| Agregar una nueva sección editable al CMS | `src/types/siteContent.ts`, `src/data/defaultSiteContent.ts`, `functions/api/admin/content.ts` (Zod), `SiteContentContext.tsx` y `src/pages/AdminPage.tsx`. |
| Cambiar tamaño máximo o formatos de subida | `functions/api/admin/upload.ts` y validaciones de cliente en `src/pages/AdminPage.tsx`. |
| Cambiar tarjeta de vista previa en WhatsApp / LinkedIn | Reemplazar `public/og-image.png` (`1200x630 px`) y revisar metadatos en `index.html`. |
| Optimizar un video pesado que se vea lento en el carrusel | Exportar en **MP4 H.264 (8-bit)**, **1080p/720p a 30 FPS**, idealmente **< 25 MB** y subirlo de nuevo en `/estudio-aleja`. |

---

## 11. Costos y Mantenimiento Preventivo

- **Facturación esperada:** `$0 USD/mes` mientras el bucket R2 (`aleja-media`, clase *Standard*) se mantenga por debajo de **10 GB de almacenamiento**, **1 millón de escrituras/mes** y **10 millones de lecturas/mes** (el tráfico de salida/reproducción es ilimitado y gratuito). Resend incluye hasta **3.000 correos/mes** gratis.
- **Único cobro recurrente:** Renovación anual del dominio `alejaeconsciente.com` en Cloudflare Registrar.
- **Higiene de R2:** Al reemplazar videos o fotos desde `/estudio-aleja`, el archivo anterior permanece en el bucket. Conviene revisar **Cloudflare R2 > `aleja-media` > Objetos** cada pocos meses y borrar archivos antiguos en desuso (eliminar objetos es gratis).
- **Alertas recomendadas:** Mantener activa la alerta de presupuesto (*Budget Alert*) en `$1 USD` en **Cloudflare > Facturación > Uso facturable**.
