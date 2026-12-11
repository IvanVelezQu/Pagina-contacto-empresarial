export const ASPECT_RATIO_VALUES = [
  "16:9",
  "4:3",
  "3:2",
  "4:5",
  "9:16",
  "3:4",
  "2:3",
  "1:1",
] as const;

export type AspectRatioOption = (typeof ASPECT_RATIO_VALUES)[number];

export interface AspectRatioMeta {
  value: AspectRatioOption;
  label: string;
  tailwindClass: string;
  heroFrameClass: string;
}

/**
 * Mapeo estático de relaciones de aspecto a clases literales de Tailwind CSS
 * (sin interpolación dinámica para evitar que Tailwind las purgue en producción).
 */
export const ASPECT_RATIO_OPTIONS: readonly AspectRatioMeta[] = [
  {
    value: "16:9",
    label: "Horizontal 16:9 — Panorámico",
    tailwindClass: "aspect-[16/9]",
    heroFrameClass: "aspect-[16/9] max-h-[75vh] w-full mx-auto",
  },
  {
    value: "4:3",
    label: "Horizontal 4:3 — Clásico",
    tailwindClass: "aspect-[4/3]",
    heroFrameClass: "aspect-[4/3] max-h-[75vh] w-full mx-auto",
  },
  {
    value: "3:2",
    label: "Horizontal 3:2 — Fotografía",
    tailwindClass: "aspect-[3/2]",
    heroFrameClass: "aspect-[3/2] max-h-[75vh] w-full mx-auto",
  },
  {
    value: "4:5",
    label: "Vertical 4:5 — Feed / Instagram",
    tailwindClass: "aspect-[4/5]",
    heroFrameClass: "aspect-[4/5] max-h-[75vh] w-full max-w-[calc(75vh*4/5)] mx-auto",
  },
  {
    value: "9:16",
    label: "Vertical 9:16 — Reels / Stories",
    tailwindClass: "aspect-[9/16]",
    heroFrameClass: "aspect-[9/16] max-h-[75vh] w-full max-w-[calc(75vh*9/16)] mx-auto",
  },
  {
    value: "3:4",
    label: "Vertical 3:4 — Retrato",
    tailwindClass: "aspect-[3/4]",
    heroFrameClass: "aspect-[3/4] max-h-[75vh] w-full max-w-[calc(75vh*3/4)] mx-auto",
  },
  {
    value: "2:3",
    label: "Vertical 2:3 — Retrato foto",
    tailwindClass: "aspect-[2/3]",
    heroFrameClass: "aspect-[2/3] max-h-[75vh] w-full max-w-[calc(75vh*2/3)] mx-auto",
  },
  {
    value: "1:1",
    label: "Cuadrado 1:1",
    tailwindClass: "aspect-square",
    heroFrameClass: "aspect-square max-h-[75vh] w-full max-w-[75vh] mx-auto",
  },
] as const;

const ASPECT_RATIO_MAP: Record<AspectRatioOption, AspectRatioMeta> = {
  "16:9": ASPECT_RATIO_OPTIONS[0],
  "4:3": ASPECT_RATIO_OPTIONS[1],
  "3:2": ASPECT_RATIO_OPTIONS[2],
  "4:5": ASPECT_RATIO_OPTIONS[3],
  "9:16": ASPECT_RATIO_OPTIONS[4],
  "3:4": ASPECT_RATIO_OPTIONS[5],
  "2:3": ASPECT_RATIO_OPTIONS[6],
  "1:1": ASPECT_RATIO_OPTIONS[7],
};

export function isValidAspectRatio(value: unknown): value is AspectRatioOption {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ASPECT_RATIO_MAP, value);
}

export function getAspectRatioClass(
  ratio: AspectRatioOption | undefined,
  fallbackClass: string,
): string {
  if (ratio && isValidAspectRatio(ratio)) {
    return ASPECT_RATIO_MAP[ratio].tailwindClass;
  }
  return fallbackClass;
}

export function getHeroFrameClasses(ratio: AspectRatioOption | undefined): string {
  if (ratio && isValidAspectRatio(ratio)) {
    return ASPECT_RATIO_MAP[ratio].heroFrameClass;
  }
  return "w-full h-[500px] max-h-[75vh]";
}
