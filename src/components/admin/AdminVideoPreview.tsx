import { useDebouncedValue } from "../../hooks/useDebouncedValue";

interface AdminVideoPreviewProps {
  src: string;
  poster?: string;
  className?: string;
}

/**
 * Vista previa de video para el panel CMS:
 * - Aplica debounce sobre las URLs para evitar destruir y recargar el <video> en cada tecla.
 * - Usa preload="metadata" para no descargar archivos completos de hasta 95 MiB al abrir el panel.
 */
export default function AdminVideoPreview({
  src,
  poster,
  className = "w-full h-full object-contain bg-[#4a3728]/5",
}: AdminVideoPreviewProps) {
  const debouncedSrc = useDebouncedValue(src.trim(), 450);
  const debouncedPoster = useDebouncedValue((poster ?? "").trim(), 450);

  if (!debouncedSrc) {
    return null;
  }

  return (
    <video
      src={debouncedSrc}
      poster={debouncedPoster || undefined}
      controls
      muted
      playsInline
      preload="metadata"
      className={className}
    />
  );
}
