import { useEffect, useState } from "react";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface NavigatorWithConnection extends Navigator {
  connection?: NetworkInformationLike;
}

export interface MediaPreferences {
  prefersReducedMotion: boolean;
  saveData: boolean;
}

function readSaveData(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as NavigatorWithConnection).connection;
  if (!conn) return false;
  return Boolean(conn.saveData) || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g";
}

function readReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useMediaPreferences(): MediaPreferences {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(readReducedMotion);
  const [saveData, setSaveData] = useState<boolean>(readSaveData);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleMotionChange = () => setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleMotionChange);

    const conn = (navigator as NavigatorWithConnection).connection;
    const handleConnectionChange = () => setSaveData(readSaveData());
    conn?.addEventListener?.("change", handleConnectionChange);

    return () => {
      mediaQuery.removeEventListener("change", handleMotionChange);
      conn?.removeEventListener?.("change", handleConnectionChange);
    };
  }, []);

  return { prefersReducedMotion, saveData };
}
