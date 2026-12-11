import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Film,
  Image as ImageIcon,
  Images,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { normalizePortfolioItem } from "../../data/defaultSiteContent";
import {
  PORTFOLIO_CATEGORY_META,
  PORTFOLIO_CATEGORY_ORDER,
  type PortfolioCategoryId,
  type PortfolioItem,
  type PortfolioMediaItem,
  type PortfolioMediaType,
} from "../../types/siteContent";
import { generateItemId, type AdminUploadKind } from "../../services/adminUploadService";
import { getAspectRatioClass } from "../../utils/aspectRatio";
import AdminVideoPreview from "./AdminVideoPreview";
import AspectRatioSelect from "./AspectRatioSelect";

export const MAX_PORTFOLIO_MEDIA_PER_PANEL = 20;

export interface UploadedPortfolioMediaPayload {
  type: PortfolioMediaType;
  url: string;
  posterUrl?: string;
}

interface PortfolioTabProps {
  items: PortfolioItem[];
  disabled: boolean;
  uploadingKey: string | null;
  onChange: (next: PortfolioItem[] | ((prev: PortfolioItem[]) => PortfolioItem[])) => void;
  onUpload: (
    uploadKey: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
    options?: { onAutoPosterUrl?: (posterUrl: string) => void },
  ) => void;
  onBatchUpload: (
    uploadKey: string,
    files: File[],
    onUploadedItem: (uploaded: UploadedPortfolioMediaPayload) => void,
  ) => void;
}

function syncItemWithMediaList(
  item: PortfolioItem,
  mediaList: PortfolioMediaItem[],
): PortfolioItem {
  const ordered = mediaList.map((m, idx) => ({ ...m, order: idx + 1 }));
  const primary = ordered[0];
  return {
    ...item,
    mediaType: primary ? primary.type : item.mediaType,
    mediaUrl: primary ? primary.url : "",
    posterUrl: primary ? (primary.posterUrl ?? "") : "",
    aspectRatio: primary?.aspectRatio,
    mediaItems: ordered,
  };
}

export default function PortfolioTab({
  items,
  disabled,
  uploadingKey,
  onChange,
  onUpload,
  onBatchUpload,
}: PortfolioTabProps) {
  const [filterCategory, setFilterCategory] = useState<PortfolioCategoryId | "all">("all");

  const visibleItems = useMemo(
    () =>
      filterCategory === "all"
        ? items
        : items.filter((item) => item.category === filterCategory),
    [items, filterCategory],
  );

  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((item, idx) => map.set(item.id, idx));
    return map;
  }, [items]);

  const getMediaList = (item: PortfolioItem): PortfolioMediaItem[] => {
    const normalized = normalizePortfolioItem(item, item.order, { keepEmptyDrafts: true });
    return normalized.mediaItems ?? [];
  };

  const updateItemField = <K extends keyof PortfolioItem>(
    id: string,
    field: K,
    value: PortfolioItem[K],
  ) => {
    onChange((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const updatePanelMediaList = (
    panelId: string,
    updater: (current: PortfolioMediaItem[]) => PortfolioMediaItem[],
  ) => {
    onChange((prev) =>
      prev.map((item) => {
        if (item.id !== panelId) return item;
        const currentList = getMediaList(item);
        const nextList = updater(currentList);
        return syncItemWithMediaList(item, nextList);
      }),
    );
  };

  const updateSingleMedia = <K extends keyof PortfolioMediaItem>(
    panelId: string,
    mediaId: string,
    field: K,
    value: PortfolioMediaItem[K],
  ) => {
    updatePanelMediaList(panelId, (list) =>
      list.map((m) => (m.id === mediaId ? { ...m, [field]: value } : m)),
    );
  };

  const addEmptyMediaSlot = (panelId: string) => {
    updatePanelMediaList(panelId, (list) => {
      if (list.length >= MAX_PORTFOLIO_MEDIA_PER_PANEL) return list;
      return [
        ...list,
        {
          id: generateItemId("pmedia"),
          type: "image",
          url: "",
          posterUrl: "",
          alt: "",
          order: list.length + 1,
        },
      ];
    });
  };

  const moveMediaInPanel = (panelId: string, index: number, direction: -1 | 1) => {
    updatePanelMediaList(panelId, (list) => {
      const target = index + direction;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeMediaFromPanel = (panelId: string, mediaId: string) => {
    updatePanelMediaList(panelId, (list) => {
      if (list.length <= 1) return list;
      return list.filter((m) => m.id !== mediaId);
    });
  };

  const moveItem = (id: string, direction: -1 | 1) => {
    const visiblePos = visibleItems.findIndex((i) => i.id === id);
    const targetVisiblePos = visiblePos + direction;
    if (visiblePos === -1 || targetVisiblePos < 0 || targetVisiblePos >= visibleItems.length) {
      return;
    }

    const fromGlobal = indexById.get(id);
    const toGlobal = indexById.get(visibleItems[targetVisiblePos].id);
    if (fromGlobal === undefined || toGlobal === undefined) return;

    const next = [...items];
    const [moved] = next.splice(fromGlobal, 1);
    next.splice(toGlobal, 0, moved);
    onChange(next.map((item, idx) => ({ ...item, order: idx + 1 })));
  };

  const addItem = () => {
    if (items.length >= 60) return;
    const category: PortfolioCategoryId =
      filterCategory === "all" ? "experiencias" : filterCategory;
    const newId = generateItemId("portfolio");
    onChange([
      ...items,
      {
        id: newId,
        category,
        title: "Nuevo trabajo",
        description: "",
        mediaType: "image",
        mediaUrl: "",
        posterUrl: "",
        mediaItems: [
          {
            id: generateItemId("pmedia"),
            type: "image",
            url: "",
            posterUrl: "",
            alt: "",
            order: 1,
          },
        ],
        order: items.length + 1,
      },
    ]);
  };

  const removeItem = (id: string) => {
    onChange(
      items
        .filter((item) => item.id !== id)
        .map((item, idx) => ({ ...item, order: idx + 1 })),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
            Portafolio ({items.length})
          </h2>
          <p className="text-sm text-[#4a3728]/70 mt-1">
            Cada panel soporta 1 o múltiples fotos (máx. 10 MB) y videos MP4/WebM (máx. 100 MB / 95
            MiB) como galería interactiva, con relación de aspecto configurable por archivo.
          </p>
        </div>

        <button
          type="button"
          onClick={addItem}
          disabled={disabled || items.length >= 60}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar trabajo
        </button>
      </div>

      {/* Filtro rápido por categoría */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterCategory("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            filterCategory === "all"
              ? "bg-[#7a8c35] text-[#f5f2e8]"
              : "bg-white border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#d4e8a0]/35"
          }`}
        >
          Todas ({items.length})
        </button>
        {PORTFOLIO_CATEGORY_ORDER.map((cat) => {
          const count = items.filter((i) => i.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                filterCategory === cat
                  ? "bg-[#7a8c35] text-[#f5f2e8]"
                  : "bg-white border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#d4e8a0]/35"
              }`}
            >
              {PORTFOLIO_CATEGORY_META[cat].label} ({count})
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-[#4a3728]/10 text-sm text-[#4a3728]/70">
          No hay trabajos en esta categoría. Usa «Agregar trabajo» para crear uno nuevo.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleItems.map((item, visibleIndex) => {
            const globalIndex = indexById.get(item.id) ?? visibleIndex;
            const mediaList = getMediaList(item);
            const batchUploadKey = `portfolio-batch-${item.id}`;
            const isPanelUploading =
              uploadingKey !== null && uploadingKey.startsWith(`portfolio-`) && uploadingKey.includes(item.id);
            const remainingSlots = MAX_PORTFOLIO_MEDIA_PER_PANEL - mediaList.length;

            return (
              <article
                key={item.id}
                className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-[#4a3728]/10 space-y-5"
              >
                {/* Cabecera del panel */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#4a3728]/10">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#d4e8a0] text-[#4a3728] font-['Fraunces',_serif] font-bold text-xs">
                      {globalIndex + 1}
                    </span>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#f5f2e8] text-[#4a3728]">
                      {PORTFOLIO_CATEGORY_META[item.category].label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#4a3728]/65">
                      <Images className="w-3.5 h-3.5" />
                      {mediaList.length}{" "}
                      {mediaList.length === 1 ? "archivo" : "archivos en galería"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveItem(item.id, -1)}
                      disabled={visibleIndex <= 0 || disabled}
                      aria-label="Subir trabajo"
                      className="p-2 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(item.id, 1)}
                      disabled={visibleIndex === visibleItems.length - 1 || disabled}
                      aria-label="Bajar trabajo"
                      className="p-2 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={disabled || isPanelUploading}
                      aria-label="Eliminar trabajo"
                      className="p-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Datos generales del panel */}
                <div className="grid md:grid-cols-12 gap-4">
                  <div className="md:col-span-4">
                    <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                      Categoría
                    </label>
                    <select
                      disabled={disabled}
                      value={item.category}
                      onChange={(e) =>
                        updateItemField(
                          item.id,
                          "category",
                          e.target.value as PortfolioCategoryId,
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                    >
                      {PORTFOLIO_CATEGORY_ORDER.map((cat) => (
                        <option key={cat} value={cat}>
                          {PORTFOLIO_CATEGORY_META[cat].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-8">
                    <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                      Título del panel
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      disabled={disabled}
                      value={item.title}
                      onChange={(e) => updateItemField(item.id, "title", e.target.value)}
                      placeholder="Nombre del proyecto, experiencia o serie fotográfica"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                    />
                  </div>

                  <div className="md:col-span-12">
                    <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                      Descripción
                    </label>
                    <textarea
                      rows={2}
                      maxLength={1200}
                      disabled={disabled}
                      value={item.description}
                      onChange={(e) => updateItemField(item.id, "description", e.target.value)}
                      placeholder="Describe el impacto, contexto o historia detrás de este trabajo..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                    />
                  </div>
                </div>

                {/* Galería de fotos / videos del panel */}
                <div className="space-y-4 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#4a3728]">
                        Archivos del panel ({mediaList.length} / {MAX_PORTFOLIO_MEDIA_PER_PANEL})
                      </h3>
                      <p className="text-xs text-[#4a3728]/65">
                        Con 2 o más archivos se mostrará automáticamente como carrusel interactivo
                        con Lightbox.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7a8c35] text-[#f5f2e8] text-xs font-medium transition-colors ${
                          disabled || isPanelUploading || remainingSlots <= 0
                            ? "opacity-45 pointer-events-none"
                            : "hover:bg-[#7a8c35]/90 cursor-pointer"
                        }`}
                      >
                        {uploadingKey === batchUploadKey ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>Subir varias fotos / videos</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/webp,image/jpeg,video/mp4,video/webm"
                          className="hidden"
                          disabled={disabled || isPanelUploading || remainingSlots <= 0}
                          onChange={(e) => {
                            const selected = Array.from(e.target.files ?? []).slice(
                              0,
                              Math.max(0, remainingSlots),
                            );
                            e.target.value = "";
                            if (selected.length === 0) return;

                            onBatchUpload(batchUploadKey, selected, (uploaded) => {
                              updatePanelMediaList(item.id, (current) => {
                                // Si hay un único slot vacío inicial, lo rellenamos primero
                                const emptyFirstIdx =
                                  current.length === 1 && !current[0].url.trim() ? 0 : -1;
                                if (emptyFirstIdx === 0) {
                                  return [
                                    {
                                      ...current[0],
                                      type: uploaded.type,
                                      url: uploaded.url,
                                      posterUrl: uploaded.posterUrl ?? "",
                                    },
                                  ];
                                }
                                if (current.length >= MAX_PORTFOLIO_MEDIA_PER_PANEL) {
                                  return current;
                                }
                                return [
                                  ...current,
                                  {
                                    id: generateItemId("pmedia"),
                                    type: uploaded.type,
                                    url: uploaded.url,
                                    posterUrl: uploaded.posterUrl ?? "",
                                    alt: "",
                                    order: current.length + 1,
                                  },
                                ];
                              });
                            });
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => addEmptyMediaSlot(item.id)}
                        disabled={disabled || remainingSlots <= 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar foto / video
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {mediaList.map((media, mediaIdx) => {
                      const mediaUploadKey = `portfolio-media-${item.id}-${media.id}`;
                      const posterUploadKey = `portfolio-poster-${item.id}-${media.id}`;
                      const isUploadingMedia = uploadingKey === mediaUploadKey;
                      const isUploadingPoster = uploadingKey === posterUploadKey;
                      const isUploadingThisMedia = isUploadingMedia || isUploadingPoster;
                      const previewAspect = getAspectRatioClass(
                        media.aspectRatio,
                        "aspect-[9/16]",
                      );

                      return (
                        <div
                          key={media.id}
                          className="rounded-2xl border border-[#4a3728]/12 bg-[#f5f2e8]/35 p-4 grid lg:grid-cols-12 gap-4 items-start"
                        >
                          {/* Controles del slide */}
                          <div className="lg:col-span-8 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#4a3728]/80">
                                Archivo #{mediaIdx + 1}{" "}
                                {mediaIdx === 0 && mediaList.length > 1 ? "(Portada principal)" : ""}
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => moveMediaInPanel(item.id, mediaIdx, -1)}
                                  disabled={mediaIdx === 0 || disabled}
                                  aria-label={`Subir archivo ${mediaIdx + 1}`}
                                  className="p-1.5 rounded-lg border border-[#4a3728]/15 bg-white hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveMediaInPanel(item.id, mediaIdx, 1)}
                                  disabled={mediaIdx === mediaList.length - 1 || disabled}
                                  aria-label={`Bajar archivo ${mediaIdx + 1}`}
                                  className="p-1.5 rounded-lg border border-[#4a3728]/15 bg-white hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeMediaFromPanel(item.id, media.id)}
                                  disabled={mediaList.length <= 1 || disabled || isUploadingThisMedia}
                                  aria-label={`Eliminar archivo ${mediaIdx + 1}`}
                                  className="p-1.5 rounded-lg border border-[#c4616a]/30 text-[#c4616a] bg-white hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                                  Tipo de archivo
                                </label>
                                <select
                                  disabled={disabled || isUploadingThisMedia}
                                  value={media.type}
                                  onChange={(e) =>
                                    updateSingleMedia(
                                      item.id,
                                      media.id,
                                      "type",
                                      e.target.value as PortfolioMediaType,
                                    )
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-sm"
                                >
                                  <option value="image">Fotografía (PNG / WebP / JPG)</option>
                                  <option value="video">Video (MP4 / WebM)</option>
                                </select>
                              </div>

                              <AspectRatioSelect
                                id={`portfolio-aspect-${media.id}`}
                                value={media.aspectRatio}
                                defaultLabel="Vertical 9:16 (por defecto)"
                                disabled={disabled}
                                compact
                                onChange={(ratio) =>
                                  updateSingleMedia(item.id, media.id, "aspectRatio", ratio)
                                }
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                                {media.type === "video" ? "URL del video" : "URL de la fotografía"}
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  disabled={disabled || isUploadingMedia}
                                  value={media.url}
                                  onChange={(e) =>
                                    updateSingleMedia(item.id, media.id, "url", e.target.value)
                                  }
                                  placeholder="https://..."
                                  className="flex-1 px-3 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-sm"
                                />
                                <label
                                  className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-xs font-medium shrink-0 transition-colors ${
                                    disabled || isUploadingMedia
                                      ? "opacity-50 pointer-events-none"
                                      : "hover:bg-[#4a3728]/90 cursor-pointer"
                                  }`}
                                >
                                  {isUploadingMedia ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {isUploadingMedia
                                      ? "Subiendo..."
                                      : media.type === "video"
                                        ? "Subir video"
                                        : "Subir foto"}
                                  </span>
                                  <input
                                    type="file"
                                    accept={
                                      media.type === "video"
                                        ? "video/mp4,video/webm"
                                        : "image/png,image/webp,image/jpeg"
                                    }
                                    className="hidden"
                                    disabled={disabled || isUploadingMedia}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      const isVideo = media.type === "video";
                                      const hasPoster = Boolean((media.posterUrl ?? "").trim());
                                      onUpload(
                                        mediaUploadKey,
                                        isVideo ? "portfolio-video" : "portfolio-image",
                                        file,
                                        (url) => updateSingleMedia(item.id, media.id, "url", url),
                                        isVideo && !hasPoster
                                          ? {
                                              onAutoPosterUrl: (posterUrl) =>
                                                updateSingleMedia(
                                                  item.id,
                                                  media.id,
                                                  "posterUrl",
                                                  posterUrl,
                                                ),
                                            }
                                          : undefined,
                                      );
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            {media.type === "video" && (
                              <div>
                                <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                                  Portada del video (opcional)
                                </label>
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    disabled={disabled || isUploadingPoster}
                                    value={media.posterUrl ?? ""}
                                    onChange={(e) =>
                                      updateSingleMedia(
                                        item.id,
                                        media.id,
                                        "posterUrl",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="https://... (JPG, PNG o WebP)"
                                    className="flex-1 px-3 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-xs"
                                  />
                                  <label
                                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#4a3728]/25 bg-white text-[#4a3728] text-xs font-medium shrink-0 transition-colors ${
                                      disabled || isUploadingPoster
                                        ? "opacity-50 pointer-events-none"
                                        : "hover:bg-[#f5f2e8] cursor-pointer"
                                    }`}
                                  >
                                    {isUploadingPoster ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <ImageIcon className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {isUploadingPoster ? "Subiendo..." : "Subir portada"}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/png,image/webp,image/jpeg"
                                      className="hidden"
                                      disabled={disabled || isUploadingPoster}
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = "";
                                        onUpload(posterUploadKey, "portfolio-image", file, (url) =>
                                          updateSingleMedia(item.id, media.id, "posterUrl", url),
                                        );
                                      }}
                                    />
                                  </label>
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                                Texto alternativo (opcional)
                              </label>
                              <input
                                type="text"
                                maxLength={240}
                                disabled={disabled}
                                value={media.alt ?? ""}
                                onChange={(e) =>
                                  updateSingleMedia(item.id, media.id, "alt", e.target.value)
                                }
                                placeholder="Descripción breve de la imagen o video"
                                className="w-full px-3 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-white text-xs"
                              />
                            </div>
                          </div>

                          {/* Vista previa con la relación de aspecto elegida */}
                          <div className="lg:col-span-4">
                            <p className="text-xs font-medium text-[#4a3728]/70 mb-1.5">
                              Vista previa ({media.aspectRatio ?? "9:16"})
                            </p>
                            <div
                              className={`${previewAspect} max-h-56 mx-auto rounded-xl overflow-hidden bg-white border border-[#4a3728]/10 flex items-center justify-center transition-all duration-300`}
                            >
                              {media.url.trim() ? (
                                media.type === "video" ? (
                                  <AdminVideoPreview
                                    src={media.url}
                                    poster={media.posterUrl}
                                    className="w-full h-full object-cover bg-[#4a3728]/5"
                                  />
                                ) : (
                                  <img
                                    src={media.url}
                                    alt={media.alt || item.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                )
                              ) : (
                                <div className="text-center p-4 text-[#4a3728]/45 text-xs">
                                  {media.type === "video" ? (
                                    <Film className="w-6 h-6 mx-auto mb-1" />
                                  ) : (
                                    <ImageIcon className="w-6 h-6 mx-auto mb-1" />
                                  )}
                                  Sin archivo aún
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
