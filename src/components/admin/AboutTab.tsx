import { ArrowDown, ArrowUp, Image as ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import type { AboutContent, AboutPhoto } from "../../types/siteContent";
import { generateItemId, type AdminUploadKind } from "../../services/adminUploadService";
import { getAspectRatioClass } from "../../utils/aspectRatio";
import AspectRatioSelect from "./AspectRatioSelect";

interface AboutTabProps {
  about: AboutContent;
  disabled: boolean;
  uploadingKey: string | null;
  onChange: (next: AboutContent) => void;
  onUpload: (
    uploadKey: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
  ) => void;
}

export default function AboutTab({
  about,
  disabled,
  uploadingKey,
  onChange,
  onUpload,
}: AboutTabProps) {
  const { photos, paragraphs } = about;

  const updatePhoto = <K extends keyof AboutPhoto>(id: string, field: K, value: AboutPhoto[K]) => {
    onChange({
      ...about,
      photos: photos.map((photo) => (photo.id === id ? { ...photo, [field]: value } : photo)),
    });
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({
      ...about,
      photos: next.map((p, idx) => ({ ...p, order: idx + 1 })),
    });
  };

  const addPhoto = () => {
    if (photos.length >= 12) return;
    onChange({
      ...about,
      photos: [
        ...photos,
        {
          id: generateItemId("about-photo"),
          url: "",
          alt: `Fotografía de Aleja ${photos.length + 1}`,
          order: photos.length + 1,
        },
      ],
    });
  };

  const removePhoto = (id: string) => {
    onChange({
      ...about,
      photos: photos
        .filter((p) => p.id !== id)
        .map((p, idx) => ({ ...p, order: idx + 1 })),
    });
  };

  const updateParagraph = (index: number, value: string) => {
    const next = [...paragraphs];
    next[index] = value;
    onChange({ ...about, paragraphs: next });
  };

  const addParagraph = () => {
    if (paragraphs.length >= 10) return;
    onChange({ ...about, paragraphs: [...paragraphs, ""] });
  };

  const removeParagraph = (index: number) => {
    if (paragraphs.length <= 1) return;
    onChange({ ...about, paragraphs: paragraphs.filter((_, idx) => idx !== index) });
  };

  return (
    <div className="space-y-8">
      {/* Fotografías de Aleja */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Fotografías de «Sobre mí»
            </h2>
            <p className="text-sm text-[#4a3728]/70 mt-1">
              Sube 1 foto para un retrato principal, 2 para composición editorial o 3+ para galería
              interactiva (PNG, WebP o JPG · máx. 10 MB).
            </p>
          </div>
          <button
            type="button"
            onClick={addPhoto}
            disabled={disabled || photos.length >= 12}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar foto
          </button>
        </div>

        {photos.length === 0 ? (
          <p className="text-sm text-[#4a3728]/65 bg-[#f5f2e8]/60 rounded-xl p-5">
            No hay fotos configuradas. Agrega al menos una foto o se mostrarán las imágenes por
            defecto.
          </p>
        ) : (
          <div className="space-y-4">
            {photos.map((photo, index) => {
              const key = `about-${photo.id}`;
              const isUploading = uploadingKey === key;
              const previewAspect = getAspectRatioClass(photo.aspectRatio, "aspect-[3/4]");

              return (
                <div
                  key={photo.id}
                  className="rounded-2xl border border-[#4a3728]/10 bg-[#f5f2e8]/35 p-4 sm:p-5 grid md:grid-cols-12 gap-5 items-center"
                >
                  <div className="md:col-span-3">
                    <div
                      className={`${previewAspect} max-h-44 mx-auto rounded-xl overflow-hidden bg-white border border-[#4a3728]/10 flex items-center justify-center transition-all duration-300`}
                    >
                      {photo.url.trim() ? (
                        <img
                          src={photo.url}
                          alt={photo.alt || `Foto ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-[#4a3728]/35" />
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-7 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        disabled={disabled || isUploading}
                        value={photo.url}
                        onChange={(e) => updatePhoto(photo.id, "url", e.target.value)}
                        placeholder="URL de la foto (https://...)"
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-sm"
                      />
                      <label
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-sm font-medium shrink-0 transition-colors ${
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
                        <span>{isUploading ? "Subiendo..." : "Subir foto"}</span>
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          className="hidden"
                          disabled={disabled || isUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            onUpload(key, "about", file, (url) => updatePhoto(photo.id, "url", url));
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor={`about-alt-${photo.id}`}
                          className="block text-xs font-medium text-[#4a3728]/80 mb-1"
                        >
                          Texto alternativo (SEO)
                        </label>
                        <input
                          id={`about-alt-${photo.id}`}
                          type="text"
                          maxLength={240}
                          disabled={disabled}
                          value={photo.alt}
                          onChange={(e) => updatePhoto(photo.id, "alt", e.target.value)}
                          placeholder="Descripción de la fotografía"
                          className="w-full px-3 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-sm"
                        />
                      </div>

                      <AspectRatioSelect
                        id={`about-aspect-${photo.id}`}
                        value={photo.aspectRatio}
                        defaultLabel="Predeterminado de Sobre mí"
                        disabled={disabled}
                        compact
                        onChange={(ratio) => updatePhoto(photo.id, "aspectRatio", ratio)}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2 flex md:flex-col items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => movePhoto(index, -1)}
                      disabled={index === 0 || disabled}
                      aria-label={`Subir foto ${index + 1}`}
                      className="p-2 rounded-lg border border-[#4a3728]/15 bg-white hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(index, 1)}
                      disabled={index === photos.length - 1 || disabled}
                      aria-label={`Bajar foto ${index + 1}`}
                      className="p-2 rounded-lg border border-[#4a3728]/15 bg-white hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      disabled={disabled || isUploading}
                      aria-label={`Eliminar foto ${index + 1}`}
                      className="p-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] bg-white hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Párrafos de biografía */}
      <section className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Biografía y párrafos
            </h2>
            <p className="text-sm text-[#4a3728]/70 mt-1">
              Cada bloque se renderiza como un párrafo separado en la sección «Sobre mí».
            </p>
          </div>
          <button
            type="button"
            onClick={addParagraph}
            disabled={disabled || paragraphs.length >= 10}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar párrafo
          </button>
        </div>

        <div className="space-y-4">
          {paragraphs.map((paragraph, index) => (
            <div key={index} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`about-paragraph-${index}`}
                  className="text-xs font-medium text-[#4a3728]/75"
                >
                  Párrafo #{index + 1}
                </label>
                {paragraphs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeParagraph(index)}
                    disabled={disabled}
                    className="inline-flex items-center gap-1 text-xs text-[#c4616a] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                )}
              </div>
              <textarea
                id={`about-paragraph-${index}`}
                rows={3}
                maxLength={1500}
                disabled={disabled}
                value={paragraph}
                onChange={(e) => updateParagraph(index, e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm leading-relaxed"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
