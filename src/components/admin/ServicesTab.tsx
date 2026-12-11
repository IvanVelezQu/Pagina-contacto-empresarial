import { ArrowDown, ArrowUp, Image as ImageIcon, Loader2, Upload } from "lucide-react";
import type { ServiceContentItem } from "../../types/siteContent";
import type { AdminUploadKind } from "../../services/adminUploadService";
import { getAspectRatioClass } from "../../utils/aspectRatio";
import AspectRatioSelect from "./AspectRatioSelect";

interface ServicesTabProps {
  services: ServiceContentItem[];
  disabled: boolean;
  uploadingKey: string | null;
  onChange: (next: ServiceContentItem[]) => void;
  onUpload: (
    uploadKey: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
  ) => void;
}

export default function ServicesTab({
  services,
  disabled,
  uploadingKey,
  onChange,
  onUpload,
}: ServicesTabProps) {
  const updateService = <K extends keyof ServiceContentItem>(
    id: string,
    field: K,
    value: ServiceContentItem[K],
  ) => {
    onChange(
      services.map((service) => (service.id === id ? { ...service, [field]: value } : service)),
    );
  };

  const moveService = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next.map((s, idx) => ({ ...s, order: idx + 1 })));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
          Servicios ({services.length})
        </h2>
        <p className="text-sm text-[#4a3728]/70 mt-1">
          Edita el título, la descripción, la relación de aspecto y la fotografía de portada de cada
          servicio (PNG, WebP o JPG · máx. 10 MB).
        </p>
      </div>

      <div className="space-y-5">
        {services.map((service, index) => {
          const key = `service-${service.id}`;
          const isUploading = uploadingKey === key;
          const previewAspect = getAspectRatioClass(service.aspectRatio, "aspect-[16/10]");

          return (
            <article
              key={service.id}
              className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-[#4a3728]/10"
            >
              <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#4a3728]/10">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#d4e8a0] text-[#4a3728] font-['Fraunces',_serif] font-bold text-sm">
                    {index + 1}
                  </span>
                  <span className="font-medium text-sm text-[#4a3728]">
                    {service.title || `Servicio #${index + 1}`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveService(index, -1)}
                    disabled={index === 0 || disabled}
                    aria-label={`Subir servicio ${index + 1}`}
                    className="p-2 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveService(index, 1)}
                    disabled={index === services.length - 1 || disabled}
                    aria-label={`Bajar servicio ${index + 1}`}
                    className="p-2 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-3">
                  <div
                    className={`${previewAspect} max-h-72 mx-auto rounded-xl overflow-hidden bg-[#f5f2e8] border border-[#4a3728]/10 flex items-center justify-center transition-all duration-300`}
                  >
                    {service.imageUrl.trim() ? (
                      <img
                        src={service.imageUrl}
                        alt={service.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-[#4a3728]/35" />
                    )}
                  </div>
                  <label
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-sm font-medium transition-colors ${
                      disabled || isUploading
                        ? "opacity-50 pointer-events-none"
                        : "hover:bg-[#4a3728]/90 cursor-pointer"
                    }`}
                  >
                    {isUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>{isUploading ? "Subiendo fotografía..." : "Subir nueva fotografía"}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      className="hidden"
                      disabled={disabled || isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        onUpload(key, "service", file, (url) =>
                          updateService(service.id, "imageUrl", url),
                        );
                      }}
                    />
                  </label>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`service-title-${service.id}`}
                        className="block text-sm font-medium text-[#4a3728] mb-1.5"
                      >
                        Título
                      </label>
                      <input
                        id={`service-title-${service.id}`}
                        type="text"
                        maxLength={160}
                        disabled={disabled}
                        value={service.title}
                        onChange={(e) => updateService(service.id, "title", e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                      />
                    </div>

                    <AspectRatioSelect
                      id={`service-aspect-${service.id}`}
                      value={service.aspectRatio}
                      defaultLabel="Horizontal predeterminado (16:10)"
                      disabled={disabled}
                      onChange={(ratio) => updateService(service.id, "aspectRatio", ratio)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`service-desc-${service.id}`}
                      className="block text-sm font-medium text-[#4a3728] mb-1.5"
                    >
                      Descripción
                    </label>
                    <textarea
                      id={`service-desc-${service.id}`}
                      rows={3}
                      maxLength={1200}
                      disabled={disabled}
                      value={service.description}
                      onChange={(e) => updateService(service.id, "description", e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm leading-relaxed"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`service-img-${service.id}`}
                      className="block text-sm font-medium text-[#4a3728] mb-1.5"
                    >
                      URL de la fotografía
                    </label>
                    <input
                      id={`service-img-${service.id}`}
                      type="text"
                      disabled={disabled || isUploading}
                      value={service.imageUrl}
                      onChange={(e) => updateService(service.id, "imageUrl", e.target.value)}
                      placeholder="https://..."
                      className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
