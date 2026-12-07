import { BookOpen, ExternalLink, Headphones, MessageCircle, Share2 } from "lucide-react";
import { buildWhatsAppUrl } from "../../data/defaultSiteContent";
import type {
  BlogSettings,
  ContactSettings,
  PodcastSettings,
  SocialSettings,
} from "../../types/siteContent";

interface ContactBlogTabProps {
  contact: ContactSettings;
  blog: BlogSettings;
  social: SocialSettings;
  podcast: PodcastSettings;
  disabled: boolean;
  onContactChange: (next: ContactSettings) => void;
  onBlogChange: (next: BlogSettings) => void;
  onSocialChange: (next: SocialSettings) => void;
  onPodcastChange: (next: PodcastSettings) => void;
}

export default function ContactBlogTab({
  contact,
  blog,
  social,
  podcast,
  disabled,
  onContactChange,
  onBlogChange,
  onSocialChange,
  onPodcastChange,
}: ContactBlogTabProps) {
  const previewWhatsAppUrl = buildWhatsAppUrl(contact);
  const hasValidSpotifyUrl = /^https?:\/\//i.test(podcast.spotifyUrl.trim());

  return (
    <div className="space-y-8">
      {/* Configuración de WhatsApp */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#d4e8a0] text-[#4a3728] flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Botón de WhatsApp
            </h2>
            <p className="text-sm text-[#4a3728]/70">
              Configura el número y el mensaje automático del botón «Hablemos por WhatsApp».
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="admin-whatsapp-number"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              Número de WhatsApp (solo dígitos con código de país)
            </label>
            <input
              id="admin-whatsapp-number"
              type="text"
              inputMode="numeric"
              maxLength={20}
              disabled={disabled}
              value={contact.whatsappNumber}
              onChange={(e) =>
                onContactChange({
                  ...contact,
                  whatsappNumber: e.target.value.replace(/\D/g, ""),
                })
              }
              placeholder="Ej. 573001234567"
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
            />
            <p className="text-xs text-[#4a3728]/60 mt-1">
              Sin signo «+», espacios ni guiones. Si se deja vacío, se usará la variable de entorno
              VITE_WHATSAPP_NUMBER.
            </p>
          </div>

          <div>
            <label
              htmlFor="admin-whatsapp-message"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              Mensaje prellenado
            </label>
            <textarea
              id="admin-whatsapp-message"
              rows={3}
              maxLength={500}
              disabled={disabled}
              value={contact.whatsappMessage}
              onChange={(e) =>
                onContactChange({ ...contact, whatsappMessage: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm leading-relaxed"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 bg-[#f5f2e8]/60 rounded-xl p-4 border border-[#4a3728]/10">
            <div className="text-xs text-[#4a3728]/75 break-all max-w-xl">
              <span className="font-semibold text-[#4a3728] block mb-0.5">Enlace generado:</span>
              {previewWhatsAppUrl}
            </div>
            <a
              href={previewWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] text-xs font-medium shrink-0 transition-colors"
            >
              <span>Probar enlace</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Redes sociales del Footer */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#d4e8a0] text-[#4a3728] flex items-center justify-center">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Redes sociales (Footer)
            </h2>
            <p className="text-sm text-[#4a3728]/70">
              Enlaces públicos de Instagram y LinkedIn que aparecen en el pie de página.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="admin-instagram-url"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              URL de Instagram
            </label>
            <input
              id="admin-instagram-url"
              type="url"
              disabled={disabled}
              value={social.instagramUrl}
              onChange={(e) =>
                onSocialChange({ ...social, instagramUrl: e.target.value })
              }
              placeholder="https://www.instagram.com/aleja_econsciente/"
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-linkedin-url"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              URL de LinkedIn
            </label>
            <input
              id="admin-linkedin-url"
              type="url"
              disabled={disabled}
              value={social.linkedinUrl}
              onChange={(e) =>
                onSocialChange({ ...social, linkedinUrl: e.target.value })
              }
              placeholder="https://www.linkedin.com/in/..."
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Podcast en Spotify */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#d4e8a0] text-[#4a3728] flex items-center justify-center">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Podcast en Spotify
            </h2>
            <p className="text-sm text-[#4a3728]/70">
              Se muestra junto a la tarjeta de Blog. Al pegar el enlace de Spotify también aparece
              en el Footer.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="inline-flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              disabled={disabled}
              checked={podcast.enabled}
              onChange={(e) =>
                onPodcastChange({ ...podcast, enabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#7a8c35] rounded"
            />
            <span className="text-sm font-medium text-[#4a3728]">
              Mostrar tarjeta de Podcast en el sitio público
            </span>
          </label>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-podcast-title"
                className="block text-sm font-medium text-[#4a3728] mb-1.5"
              >
                Título del Podcast
              </label>
              <input
                id="admin-podcast-title"
                type="text"
                maxLength={140}
                disabled={disabled}
                value={podcast.title}
                onChange={(e) =>
                  onPodcastChange({ ...podcast, title: e.target.value })
                }
                placeholder="Escucha nuestras historias"
                className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="admin-podcast-spotify"
                className="block text-sm font-medium text-[#4a3728] mb-1.5"
              >
                URL de Spotify (opcional hasta publicar)
              </label>
              <input
                id="admin-podcast-spotify"
                type="url"
                disabled={disabled}
                value={podcast.spotifyUrl}
                onChange={(e) =>
                  onPodcastChange({ ...podcast, spotifyUrl: e.target.value })
                }
                placeholder="https://open.spotify.com/show/..."
                className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-podcast-description"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              Descripción breve
            </label>
            <textarea
              id="admin-podcast-description"
              rows={2}
              maxLength={600}
              disabled={disabled}
              value={podcast.description}
              onChange={(e) =>
                onPodcastChange({ ...podcast, description: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm leading-relaxed"
            />
          </div>

          {hasValidSpotifyUrl && (
            <div className="flex items-center justify-between gap-3 bg-[#f5f2e8]/60 rounded-xl p-3.5 border border-[#4a3728]/10">
              <span className="text-xs text-[#4a3728]/80 truncate">
                Enlace activo: <strong>{podcast.spotifyUrl}</strong>
              </span>
              <a
                href={podcast.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7a8c35] text-[#f5f2e8] text-xs font-medium shrink-0"
              >
                <span>Abrir en Spotify</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Configuración de la sección Blog */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#d4e8a0] text-[#4a3728] flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Sección Blog
            </h2>
            <p className="text-sm text-[#4a3728]/70">
              Controla el estado «En construcción» y el mensaje visible en el bloque de Blog.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="inline-flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              disabled={disabled}
              checked={blog.underConstruction}
              onChange={(e) =>
                onBlogChange({ ...blog, underConstruction: e.target.checked })
              }
              className="w-4 h-4 accent-[#7a8c35] rounded"
            />
            <span className="text-sm font-medium text-[#4a3728]">
              Mostrar insignia «Blog · En construcción»
            </span>
          </label>

          <div>
            <label
              htmlFor="admin-blog-title"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              Título de la sección
            </label>
            <input
              id="admin-blog-title"
              type="text"
              maxLength={120}
              disabled={disabled}
              value={blog.title}
              onChange={(e) => onBlogChange({ ...blog, title: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="admin-blog-message"
              className="block text-sm font-medium text-[#4a3728] mb-1.5"
            >
              Mensaje visible
            </label>
            <textarea
              id="admin-blog-message"
              rows={3}
              maxLength={1500}
              disabled={disabled}
              value={blog.message}
              onChange={(e) => onBlogChange({ ...blog, message: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm leading-relaxed"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
