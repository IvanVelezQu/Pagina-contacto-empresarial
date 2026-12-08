import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultSiteContent, mergeWithDefaultSiteContent } from "../data/defaultSiteContent";
import type { SiteContent } from "../types/siteContent";

interface SiteContentContextValue {
  content: SiteContent;
  isLoading: boolean;
  source: "kv" | "default";
}

const SiteContentContext = createContext<SiteContentContextValue>({
  content: defaultSiteContent,
  isLoading: false,
  source: "default",
});

interface ContentApiResponse {
  ok?: boolean;
  content?: Partial<SiteContent> | null;
}

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(() => structuredClone(defaultSiteContent));
  const [isLoading, setIsLoading] = useState(true);
  const [source, setSource] = useState<"kv" | "default">("default");

  useEffect(() => {
    const controller = new AbortController();

    const loadSiteContent = async () => {
      try {
        const response = await fetch("/api/content", {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as ContentApiResponse;
        if (!controller.signal.aborted && data.ok && data.content) {
          setContent(mergeWithDefaultSiteContent(data.content));
          setSource("kv");
        }
      } catch {
        // Si falla la red o no hay datos en KV, conservamos defaultSiteContent
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadSiteContent();
    return () => controller.abort();
  }, []);

  const value = useMemo(
    () => ({ content, isLoading, source }),
    [content, isLoading, source],
  );

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentContextValue {
  return useContext(SiteContentContext);
}
