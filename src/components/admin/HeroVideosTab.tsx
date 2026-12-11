import {
  ArrowDown,
  ArrowUp,
  Film,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type { HeroVideo } from "../../data/heroVideos";
import type { AdminUploadKind } from "../../services/adminUploadService";
import { getAspectRatioClass, type AspectRatioOption } from "../../utils/aspectRatio";
import AdminVideoPreview from "./AdminVideoPreview";
import AspectRatioSelect from "./AspectRatioSelect";

export const MIN_HERO_VIDEOS = 1;
export const MAX_HERO_VIDEOS = 6;

interface HeroVideosTabProps {
  videos: HeroVideo[];
  videosSource: "kv" | "fallback";
  disabled: boolean;
  uploadingKey: string | null;
  onAddVideo: () => void;
  onRemoveVideo: (id: string) => void;
  onMoveVideo: (index: number, direction: -1 | 1) => void;
  onUpdateField: (id: string, field: "title" | "videoUrl" | "posterUrl", value: string) => void;
  onUpdateAspectRatio: (id: string, ratio: AspectRatioOption | undefined) => void;
  onUpload: (
    uploadKey: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
    options?: { onAutoPosterUrl?: (posterUrl: string) => void },
  ) => void;
}

export default function HeroVideosTab({
  videos,
  videosSource,
  disabled,
  uploadingKey,
  onAddVideo,
  onRemoveVideo,
  onMoveVideo,
  onUpdateField,
  onUpdateAspectRatio,
  onUpload,
}: HeroVideosTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
            <Film className="w-3.5 h-3.5" />
            Carrusel del Hero · {videos.length} de {MAX_HERO_VIDEOS} videos
          </div>
          <h1 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
            Gestión de videos del Hero
          </h1>
          <p className="text-[#4a3728]/75 text-sm sm:text-base mt-1.5">
            Se recomiendan 3 videos (mínimo {MIN_HERO_VIDEOS}, máximo {MAX_HERO_VIDEOS}). Sube
            archivos MP4 o WebM (máx. 100 MB / 95 MiB) y portadas JPG, PNG o WebP (máx. 10 MB), o
            pega una URL HTTPS.
          </p>
          <p className="text-[#4a3728]/65 text-xs sm:text-sm mt-1">
            Recomendación: exporta en formato móvil H.264 720p a 30 FPS (&lt;15–20 MB) para asegurar
            reproducción fluida en 4G; si no subes portada, se genera automáticamente en WebP.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {videosSource === "fallback" && (
            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-[#4a3728]/15 text-xs text-[#4a3728]/75">
              Videos locales por defecto (sin guardar en KV)
            </span>
          )}
          <button
            type="button"
            onClick={onAddVideo}
            disabled={videos.length >= MAX_HERO_VIDEOS || disabled}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar video
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {videos.map((video, index) => {
          const videoUploadKey = `hero-video-${video.id}`;
          const posterUploadKey = `hero-poster-${video.id}`;
          const isUploadingThis =
            uploadingKey === videoUploadKey || uploadingKey === posterUploadKey;
          const previewAspectClass = getAspectRatioClass(video.aspectRatio, "aspect-[4/5]");

          return (
            <article
              key={video.id}
              className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#4a3728]/10">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#d4e8a0] text-[#4a3728] font-['Fraunces',_serif] font-bold text-sm">
                    {index + 1}
                  </span>
                  <span className="font-medium text-sm text-[#4a3728]/80">
                    Posición #{index + 1} en el carrusel
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onMoveVideo(index, -1)}
                    disabled={index === 0 || disabled}
                    aria-label={`Subir video ${index + 1}`}
                    className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveVideo(index, 1)}
                    disabled={index === videos.length - 1 || disabled}
                    aria-label={`Bajar video ${index + 1}`}
                    className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveVideo(video.id)}
                    disabled={videos.length <= MIN_HERO_VIDEOS || disabled || isUploadingThis}
                    aria-label={`Eliminar video ${index + 1}`}
                    className="p-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`title-${video.id}`}
                        className="block text-sm font-medium text-[#4a3728] mb-1.5"
                      >
                        Título del video
                      </label>
                      <input
                        id={`title-${video.id}`}
                        type="text"
                        maxLength={160}
                        disabled={disabled}
                        value={video.title}
                        onChange={(e) => onUpdateField(video.id, "title", e.target.value)}
                        placeholder="Ej. Campaña de turismo comunitario"
                        className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                      />
                    </div>

                    <AspectRatioSelect
                      id={`aspect-${video.id}`}
                      value={video.aspectRatio}
                      defaultLabel="Predeterminado del Hero"
                      disabled={disabled}
                      onChange={(ratio) => onUpdateAspectRatio(video.id, ratio)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`videoUrl-${video.id}`}
                      className="block text-sm font-medium text-[#4a3728] mb-1.5"
                    >
                      URL del video (MP4 / WebM)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id={`videoUrl-${video.id}`}
                        type="text"
                        disabled={disabled || isUploadingThis}
                        value={video.videoUrl}
                        onChange={(e) => onUpdateField(video.id, "videoUrl", e.target.value)}
                        placeholder="https://... o /videos/01.mp4"
                        className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                      />
                      <label
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-sm font-medium shrink-0 transition-colors ${
                          isUploadingThis || disabled
                            ? "opacity-50 pointer-events-none"
                            : "hover:bg-[#4a3728]/90 cursor-pointer"
                        }`}
                      >
                        <Upload className="w-4 h-4" />
                        <span>Subir video</span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          disabled={isUploadingThis || disabled}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            const hasPoster = Boolean((video.posterUrl ?? "").trim());
                            onUpload(
                              videoUploadKey,
                              "video",
                              file,
                              (url) => onUpdateField(video.id, "videoUrl", url),
                              hasPoster
                                ? undefined
                                : {
                                    onAutoPosterUrl: (posterUrl) =>
                                      onUpdateField(video.id, "posterUrl", posterUrl),
                                  },
                            );
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`posterUrl-${video.id}`}
                      className="block text-sm font-medium text-[#4a3728] mb-1.5"
                    >
                      URL de imagen de portada (opcional)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id={`posterUrl-${video.id}`}
                        type="text"
                        disabled={disabled || isUploadingThis}
                        value={video.posterUrl ?? ""}
                        onChange={(e) => onUpdateField(video.id, "posterUrl", e.target.value)}
                        placeholder="https://... (JPG, PNG o WebP)"
                        className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                      />
                      <label
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#4a3728]/25 text-[#4a3728] text-sm font-medium shrink-0 transition-colors ${
                          isUploadingThis || disabled
                            ? "opacity-50 pointer-events-none"
                            : "hover:bg-[#f5f2e8] cursor-pointer"
                        }`}
                      >
                        <ImageIcon className="w-4 h-4" />
                        <span>Subir portada</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={isUploadingThis || disabled}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            onUpload(posterUploadKey, "poster", file, (url) =>
                              onUpdateField(video.id, "posterUrl", url),
                            );
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-[#4a3728]/70 mb-2">
                    Vista previa antes de publicar
                  </p>
                  <div
                    className={`rounded-2xl overflow-hidden bg-[#f5f2e8] border border-[#4a3728]/10 ${previewAspectClass} max-h-[320px] mx-auto flex items-center justify-center transition-all duration-300`}
                  >
                    {video.videoUrl.trim() ? (
                      <AdminVideoPreview
                        src={video.videoUrl}
                        poster={video.posterUrl}
                        className={`w-full h-full ${
                          video.aspectRatio ? "object-cover" : "object-contain"
                        } bg-[#4a3728]/5`}
                      />
                    ) : (
                      <div className="text-center p-6 text-[#4a3728]/50 text-sm">
                        <Film className="w-8 h-8 mx-auto mb-2 opacity-60" />
                        Sube un video o pega una URL para ver la vista previa.
                      </div>
                    )}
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
