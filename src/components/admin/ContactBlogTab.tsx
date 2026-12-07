import { BookOpen, ExternalLink, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "../../data/defaultSiteContent";
import type { BlogSettings, ContactSettings } from "../../types/siteContent";

interface ContactBlogTabProps {
  contact: ContactSettings;
  blog: BlogSettings;
  disabled: boolean;
  onContactChange: (next: ContactSettings) => void;
  onBlogChange: (next: BlogSettings) => void;
}

export default function ContactBlogTab({
  contact,
  blog,
  disabled,
  onContactChange,
  onBlogChange,
}: ContactBlogTabProps) {
  const previewWhatsAppUrl = buildWhatsAppUrl(contact);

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
              Mostrar insignia «Próximamente · En construcción»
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
