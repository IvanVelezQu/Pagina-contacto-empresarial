import { useEffect, useState } from "react";
import {
  Leaf,
  Lock,
  LogOut,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Image as ImageIcon,
  Film,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  User,
  Briefcase,
  Award,
  FolderKanban,
  MessageSquare,
} from "lucide-react";
import {
  fetchHeroVideos,
  getOrderedHeroVideos,
  type HeroVideo,
} from "../data/heroVideos";
import { defaultSiteContent, mergeWithDefaultSiteContent } from "../data/defaultSiteContent";
import type { SiteContent } from "../types/siteContent";
import {
  generateItemId,
  uploadAdminMedia,
  type AdminUploadKind,
} from "../services/adminUploadService";
import AboutTab from "../components/admin/AboutTab";
import ServicesTab from "../components/admin/ServicesTab";
import BrandsTab from "../components/admin/BrandsTab";
import PortfolioTab from "../components/admin/PortfolioTab";
import ContactBlogTab from "../components/admin/ContactBlogTab";

const MIN_VIDEOS = 1;
const MAX_VIDEOS = 6;

type AdminTabId = "hero" | "about" | "services" | "brands" | "portfolio" | "contact-blog";

const ADMIN_TABS: { id: AdminTabId; label: string; icon: typeof Film }[] = [
  { id: "hero", label: "Videos Hero", icon: Film },
  { id: "about", label: "Sobre mí", icon: User },
  { id: "services", label: "Servicios", icon: Briefcase },
  { id: "brands", label: "Marcas y Logos", icon: Award },
  { id: "portfolio", label: "Portafolio", icon: FolderKanban },
  { id: "contact-blog", label: "Contacto y Blog", icon: MessageSquare },
];

interface FeedbackState {
  type: "success" | "error";
  message: string;
}

export default function AdminPage() {
  const [authStatus, setAuthStatus] = useState<"checking" | "authenticated" | "unauthenticated">(
    "checking",
  );
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [activeTab, setActiveTab] = useState<AdminTabId>("hero");

  // Estado del formulario de login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Estado de Videos Hero
  const [videos, setVideos] = useState<HeroVideo[]>([]);
  const [savedVideosSnapshot, setSavedVideosSnapshot] = useState<string>("");
  const [videosSource, setVideosSource] = useState<"kv" | "fallback">("fallback");

  // Estado de Contenido Integral del Sitio (SiteContent)
  const [siteContent, setSiteContent] = useState<SiteContent>(() =>
    structuredClone(defaultSiteContent),
  );
  const [savedContentSnapshot, setSavedContentSnapshot] = useState<string>(() =>
    JSON.stringify(defaultSiteContent),
  );
  const [contentSource, setContentSource] = useState<"kv" | "default">("default");

  // Estados globales del panel
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadingLabel, setUploadingLabel] = useState<string>("");

  const hasUnsavedVideos =
    savedVideosSnapshot !== "" && JSON.stringify(videos) !== savedVideosSnapshot;
  const hasUnsavedContent = JSON.stringify(siteContent) !== savedContentSnapshot;
  const isCurrentTabDirty = activeTab === "hero" ? hasUnsavedVideos : hasUnsavedContent;
  const isAnyUploading = uploadingKey !== null;

  const loadAllAdminData = async () => {
    setIsLoadingData(true);
    try {
      const [videosRes, contentRes] = await Promise.all([
        fetchHeroVideos(),
        fetch("/api/content", {
          method: "GET",
          headers: { Accept: "application/json" },
        })
          .then(async (res) => {
            if (!res.ok) return null;
            return (await res.json()) as { ok?: boolean; content?: Partial<SiteContent> | null };
          })
          .catch(() => null),
      ]);

      setVideos(videosRes.videos);
      setSavedVideosSnapshot(JSON.stringify(videosRes.videos));
      setVideosSource(videosRes.source);

      if (contentRes?.ok && contentRes.content) {
        const merged = mergeWithDefaultSiteContent(contentRes.content);
        setSiteContent(merged);
        setSavedContentSnapshot(JSON.stringify(merged));
        setContentSource("kv");
      } else {
        const fallback = structuredClone(defaultSiteContent);
        setSiteContent(fallback);
        setSavedContentSnapshot(JSON.stringify(fallback));
        setContentSource("default");
      }
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const res = await fetch("/api/admin/session", {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        if (!active) return;

        if (res.ok) {
          const data = (await res.json()) as { email?: string };
          setAdminEmail(data.email ?? "");
          setAuthStatus("authenticated");
          await loadAllAdminData();
          return;
        }
      } catch {
        // Mostrar vista de login si falla la verificación
      }

      if (active) {
        setAuthStatus("unauthenticated");
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim() || !loginPassword) {
      setLoginError("Ingresa tu correo y contraseña.");
      return;
    }

    setIsLoggingIn(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        email?: string;
        message?: string;
      };

      if (!response.ok || !data.ok) {
        setLoginError(data.message || "Credenciales inválidas");
        return;
      }

      setAdminEmail(data.email ?? loginEmail.trim());
      setLoginPassword("");
      setAuthStatus("authenticated");
      setFeedback(null);
      await loadAllAdminData();
    } catch {
      setLoginError("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/admin/session", {
        method: "DELETE",
        credentials: "include",
      });
    } finally {
      setIsLoggingOut(false);
      setAdminEmail("");
      setVideos([]);
      setSavedVideosSnapshot("");
      setFeedback(null);
      setAuthStatus("unauthenticated");
    }
  };

  const handleSharedUpload = async (
    key: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
  ) => {
    if (!file) return;
    setFeedback(null);
    setUploadingKey(key);
    setUploadingLabel(file.name);

    const result = await uploadAdminMedia(file, kind);

    setUploadingKey(null);
    setUploadingLabel("");

    if (result.status === 401) {
      setAuthStatus("unauthenticated");
      setLoginError("Tu sesión expiró. Inicia sesión nuevamente para continuar.");
      return;
    }

    if (!result.ok || !result.url) {
      setFeedback({
        type: "error",
        message: result.message || "No fue posible subir el archivo a Cloudflare R2.",
      });
      return;
    }

    onUrl(result.url);
    setFeedback({
      type: "success",
      message:
        "Archivo subido correctamente a R2. Recuerda presionar «Guardar cambios» para publicarlo en el sitio.",
    });
  };

  // --- Acciones de Videos Hero ---
  const updateVideoField = (
    id: string,
    field: "title" | "videoUrl" | "posterUrl",
    value: string,
  ) => {
    setVideos((prev) =>
      prev.map((video) => (video.id === id ? { ...video, [field]: value } : video)),
    );
  };

  const moveVideo = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= videos.length) return;

    setVideos((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next.map((item, idx) => ({ ...item, order: idx + 1 }));
    });
  };

  const addVideo = () => {
    if (videos.length >= MAX_VIDEOS) return;
    setFeedback(null);
    setVideos((prev) => [
      ...prev,
      {
        id: generateItemId("hero"),
        title: `Historia destacada ${prev.length + 1}`,
        videoUrl: "",
        posterUrl: "",
        order: prev.length + 1,
      },
    ]);
  };

  const removeVideo = (id: string) => {
    if (videos.length <= MIN_VIDEOS) return;
    setFeedback(null);
    setVideos((prev) =>
      prev
        .filter((item) => item.id !== id)
        .map((item, idx) => ({ ...item, order: idx + 1 })),
    );
  };

  const handleSaveHeroVideos = async () => {
    setFeedback(null);

    if (videos.length < MIN_VIDEOS || videos.length > MAX_VIDEOS) {
      setFeedback({
        type: "error",
        message: `Debes configurar entre ${MIN_VIDEOS} y ${MAX_VIDEOS} videos.`,
      });
      return;
    }

    const sanitizedPayload = videos.map((video, idx) => ({
      id: video.id.trim() || generateItemId("hero"),
      title: video.title.trim(),
      videoUrl: video.videoUrl.trim(),
      posterUrl: (video.posterUrl ?? "").trim(),
      order: idx + 1,
    }));

    if (sanitizedPayload.some((v) => !v.title || !v.videoUrl)) {
      setFeedback({
        type: "error",
        message:
          "Todos los videos deben tener un título y una URL de video válida antes de guardar.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/videos", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ videos: sanitizedPayload }),
      });

      if (response.status === 401) {
        setAuthStatus("unauthenticated");
        setLoginError("Tu sesión expiró. Inicia sesión nuevamente para guardar los cambios.");
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        videos?: HeroVideo[];
        message?: string;
      };

      if (!response.ok || !data.ok) {
        setFeedback({
          type: "error",
          message: data.message || "No se pudieron guardar los videos en el sitio.",
        });
        return;
      }

      const nextVideos = Array.isArray(data.videos) ? data.videos : sanitizedPayload;
      setVideos(nextVideos);
      setSavedVideosSnapshot(JSON.stringify(nextVideos));
      setVideosSource("kv");
      setFeedback({
        type: "success",
        message: data.message || "Videos del Hero guardados y publicados en el sitio.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Error de conexión al guardar los videos. Inténtalo nuevamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Guardar SiteContent (Sobre mí, Servicios, Marcas, Portafolio, Contacto y Blog) ---
  const handleSaveSiteContent = async () => {
    setFeedback(null);

    const payload: SiteContent = {
      about: {
        photos: siteContent.about.photos
          .filter((p) => p.url.trim().length > 0)
          .map((p, idx) => ({
            id: p.id.trim() || generateItemId("about-photo"),
            url: p.url.trim(),
            alt: p.alt.trim() || `Fotografía de Aleja ${idx + 1}`,
            order: idx + 1,
          })),
        paragraphs: siteContent.about.paragraphs
          .map((p) => p.trim())
          .filter((p) => p.length > 0),
      },
      portfolio: siteContent.portfolio.map((item, idx) => ({
        id: item.id.trim() || generateItemId("portfolio"),
        category: item.category,
        title: item.title.trim(),
        description: item.description.trim(),
        mediaType: item.mediaType,
        mediaUrl: item.mediaUrl.trim(),
        posterUrl: (item.posterUrl ?? "").trim(),
        order: idx + 1,
      })),
      services: siteContent.services.map((service, idx) => ({
        id: service.id.trim() || generateItemId("service"),
        title: service.title.trim(),
        description: service.description.trim(),
        imageUrl: service.imageUrl.trim(),
        order: idx + 1,
      })),
      brands: siteContent.brands.map((brand, idx) => ({
        id: brand.id.trim() || generateItemId("brand"),
        name: brand.name.trim(),
        logoUrl: brand.logoUrl.trim(),
        websiteUrl: (brand.websiteUrl ?? "").trim(),
        order: idx + 1,
      })),
      contact: {
        whatsappNumber: siteContent.contact.whatsappNumber.replace(/\D/g, ""),
        whatsappMessage: siteContent.contact.whatsappMessage.trim(),
      },
      blog: {
        underConstruction: siteContent.blog.underConstruction,
        title: siteContent.blog.title.trim(),
        message: siteContent.blog.message.trim(),
      },
      social: {
        instagramUrl: siteContent.social.instagramUrl.trim(),
        linkedinUrl: siteContent.social.linkedinUrl.trim(),
      },
      podcast: {
        enabled: siteContent.podcast.enabled,
        title: siteContent.podcast.title.trim(),
        description: siteContent.podcast.description.trim(),
        spotifyUrl: siteContent.podcast.spotifyUrl.trim(),
      },
    };

    if (payload.about.paragraphs.length === 0) {
      setFeedback({
        type: "error",
        message: "La sección «Sobre mí» debe tener al menos 1 párrafo no vacío.",
      });
      return;
    }

    if (payload.portfolio.some((p) => !p.title || !p.mediaUrl)) {
      setFeedback({
        type: "error",
        message: "Todos los trabajos del Portafolio deben tener título y una URL o archivo válido.",
      });
      return;
    }

    if (payload.services.some((s) => !s.title || !s.description || !s.imageUrl)) {
      setFeedback({
        type: "error",
        message: "Todos los Servicios deben tener título, descripción y fotografía.",
      });
      return;
    }

    if (payload.brands.some((b) => !b.name)) {
      setFeedback({
        type: "error",
        message: "Todas las Marcas deben tener un nombre.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ content: payload }),
      });

      if (response.status === 401) {
        setAuthStatus("unauthenticated");
        setLoginError("Tu sesión expiró. Inicia sesión nuevamente para guardar los cambios.");
        return;
      }

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        content?: SiteContent;
        message?: string;
      };

      if (!response.ok || !data.ok) {
        setFeedback({
          type: "error",
          message: data.message || "No fue posible guardar el contenido del sitio.",
        });
        return;
      }

      const saved = data.content ? mergeWithDefaultSiteContent(data.content) : payload;
      setSiteContent(saved);
      setSavedContentSnapshot(JSON.stringify(saved));
      setContentSource("kv");
      setFeedback({
        type: "success",
        message: data.message || "Contenido del sitio guardado y publicado correctamente.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Error de conexión al guardar el contenido. Inténtalo nuevamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrimarySave = () => {
    if (activeTab === "hero") {
      void handleSaveHeroVideos();
    } else {
      void handleSaveSiteContent();
    }
  };

  if (authStatus === "checking") {
    return (
      <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[#4a3728]/80">
          <Loader2 className="w-5 h-5 animate-spin text-[#7a8c35]" />
          <span>Verificando sesión de administrador...</span>
        </div>
      </div>
    );
  }

  if (authStatus === "unauthenticated") {
    return (
      <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif] flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-[#4a3728] hover:opacity-80 transition-opacity mb-6"
            >
              <Leaf className="w-6 h-6 text-[#7a8c35]" />
              <span className="font-['Fraunces',_serif] text-2xl font-bold tracking-tight">
                aleja_econsciente
              </span>
            </a>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
              <Lock className="w-3.5 h-3.5" />
              Panel Administrador
            </div>
            <h1 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Iniciar sesión
            </h1>
            <p className="text-sm text-[#4a3728]/75 mt-2">
              Gestiona los videos, fotografías, marcas y textos del sitio.
            </p>
          </div>

          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-[#4a3728]/10">
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-sm font-medium text-[#4a3728] mb-2"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isLoggingIn}
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@tudominio.com"
                  className="w-full px-4 py-3 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] focus:border-transparent outline-none transition-all bg-[#f5f2e8]/40"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-medium text-[#4a3728] mb-2"
                >
                  Contraseña
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={isLoggingIn}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-3 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] focus:border-transparent outline-none transition-all bg-[#f5f2e8]/40"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#c4616a]/10 border border-[#c4616a]/30 text-[#4a3728] text-sm"
                >
                  <AlertCircle className="w-4 h-4 text-[#c4616a] shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                aria-busy={isLoggingIn}
                className="w-full py-3.5 bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verificando acceso...
                  </>
                ) : (
                  "Ingresar al panel"
                )}
              </button>
            </form>
          </div>

          <div className="text-center mt-6">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al sitio público
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif]">
      {/* Barra superior del panel */}
      <header className="sticky top-0 z-40 bg-[#f5f2e8]/95 backdrop-blur-md border-b border-[#4a3728]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Leaf className="w-6 h-6 text-[#7a8c35] shrink-0" />
            <div className="min-w-0">
              <span className="font-['Fraunces',_serif] text-lg sm:text-xl font-bold text-[#4a3728] block leading-tight truncate">
                aleja_econsciente
              </span>
              <span className="text-xs text-[#4a3728]/65 block truncate">
                Estudio CMS{adminEmail ? ` · ${adminEmail}` : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {(hasUnsavedVideos || hasUnsavedContent) && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c4616a]/15 text-[#c4616a] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#c4616a]" />
                Cambios sin guardar
              </span>
            )}
            <button
              type="button"
              onClick={handlePrimarySave}
              disabled={isSaving || isAnyUploading || isLoadingData}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] transition-colors disabled:opacity-55 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Guardar cambios</span>
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-[#4a3728]/20 text-[#4a3728] hover:bg-[#d4e8a0]/30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Ver sitio</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span className="hidden md:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>

        {/* Barra de pestañas */}
        <div className="border-t border-[#4a3728]/10 bg-white/75">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 overflow-x-auto py-2.5">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showDot =
                (tab.id === "hero" && hasUnsavedVideos) ||
                (tab.id !== "hero" && hasUnsavedContent && isActive);

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setFeedback(null);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#7a8c35] text-[#f5f2e8] shadow-xs"
                      : "text-[#4a3728]/80 hover:bg-[#d4e8a0]/40 hover:text-[#4a3728]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {showDot && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isActive ? "bg-[#d4e8a0]" : "bg-[#c4616a]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Indicador móvil de cambios sin guardar */}
        {isCurrentTabDirty && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#c4616a]/10 border border-[#c4616a]/25 text-xs sm:text-sm text-[#4a3728]">
            <span>
              Tienes <strong>cambios sin guardar</strong> en esta sección.
            </span>
            <button
              type="button"
              onClick={handlePrimarySave}
              disabled={isSaving || isAnyUploading}
              className="px-3.5 py-1.5 rounded-lg bg-[#7a8c35] text-[#f5f2e8] text-xs font-medium hover:bg-[#7a8c35]/90 disabled:opacity-55 cursor-pointer"
            >
              Guardar ahora
            </button>
          </div>
        )}

        {/* Indicador de subida en progreso */}
        {isAnyUploading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white rounded-xl p-4 border border-[#7a8c35]/30 space-y-2"
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#4a3728]">
              <Loader2 className="w-4 h-4 animate-spin text-[#7a8c35] shrink-0" />
              <span className="truncate">
                Subiendo <strong>{uploadingLabel || "archivo"}</strong> a Cloudflare R2...
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#f5f2e8] overflow-hidden">
              <div className="h-full w-2/3 bg-[#7a8c35] rounded-full animate-pulse" />
            </div>
          </div>
        )}

        {/* Feedback global */}
        {feedback && (
          <div
            role={feedback.type === "success" ? "status" : "alert"}
            aria-live={feedback.type === "success" ? "polite" : "assertive"}
            className={
              feedback.type === "success"
                ? "flex items-start gap-3 p-4 rounded-xl bg-[#d4e8a0]/45 border border-[#7a8c35]/35 text-[#4a3728] text-sm"
                : "flex items-start gap-3 p-4 rounded-xl bg-[#c4616a]/10 border border-[#c4616a]/30 text-[#4a3728] text-sm"
            }
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-[#7a8c35] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#c4616a] shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {isLoadingData ? (
          <div className="bg-white rounded-[2rem] p-12 border border-[#4a3728]/10 flex items-center justify-center gap-3 text-[#4a3728]/75">
            <Loader2 className="w-5 h-5 animate-spin text-[#7a8c35]" />
            <span>Cargando contenido actual del sitio...</span>
          </div>
        ) : (
          <>
            {/* PESTAÑA 1: VIDEOS HERO (gestor existente intacto) */}
            {activeTab === "hero" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
                      <Film className="w-3.5 h-3.5" />
                      Carrusel del Hero · {videos.length} de {MAX_VIDEOS} videos
                    </div>
                    <h1 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
                      Gestión de videos del Hero
                    </h1>
                    <p className="text-[#4a3728]/75 text-sm sm:text-base mt-1.5">
                      Se recomiendan 3 videos (mínimo {MIN_VIDEOS}, máximo {MAX_VIDEOS}). Sube
                      archivos MP4 o WebM (máx. 100 MB / 95 MiB) y portadas JPG, PNG o WebP (máx.
                      10 MB), o pega una URL HTTPS.
                    </p>
                    <p className="text-[#4a3728]/65 text-xs sm:text-sm mt-1">
                      Recomendación: utiliza videos optimizados (&lt;25 MB) para asegurar una carga
                      rápida en dispositivos móviles.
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
                      onClick={addVideo}
                      disabled={videos.length >= MAX_VIDEOS || isSaving}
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
                              onClick={() => moveVideo(index, -1)}
                              disabled={index === 0 || isSaving}
                              aria-label={`Subir video ${index + 1}`}
                              className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveVideo(index, 1)}
                              disabled={index === videos.length - 1 || isSaving}
                              aria-label={`Bajar video ${index + 1}`}
                              className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeVideo(video.id)}
                              disabled={videos.length <= MIN_VIDEOS || isSaving || isUploadingThis}
                              aria-label={`Eliminar video ${index + 1}`}
                              className="p-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid lg:grid-cols-12 gap-6 items-start">
                          <div className="lg:col-span-7 space-y-5">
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
                                disabled={isSaving}
                                value={video.title}
                                onChange={(e) =>
                                  updateVideoField(video.id, "title", e.target.value)
                                }
                                placeholder="Ej. Campaña de turismo comunitario"
                                className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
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
                                  disabled={isSaving || isUploadingThis}
                                  value={video.videoUrl}
                                  onChange={(e) =>
                                    updateVideoField(video.id, "videoUrl", e.target.value)
                                  }
                                  placeholder="https://... o /videos/01.mp4"
                                  className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                                />
                                <label
                                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-sm font-medium shrink-0 transition-colors ${
                                    isUploadingThis || isSaving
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
                                    disabled={isUploadingThis || isSaving}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      void handleSharedUpload(
                                        videoUploadKey,
                                        "video",
                                        file,
                                        (url) => updateVideoField(video.id, "videoUrl", url),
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
                                  disabled={isSaving || isUploadingThis}
                                  value={video.posterUrl ?? ""}
                                  onChange={(e) =>
                                    updateVideoField(video.id, "posterUrl", e.target.value)
                                  }
                                  placeholder="https://... (JPG, PNG o WebP)"
                                  className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                                />
                                <label
                                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#4a3728]/25 text-[#4a3728] text-sm font-medium shrink-0 transition-colors ${
                                    isUploadingThis || isSaving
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
                                    disabled={isUploadingThis || isSaving}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      void handleSharedUpload(
                                        posterUploadKey,
                                        "poster",
                                        file,
                                        (url) => updateVideoField(video.id, "posterUrl", url),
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
                            <div className="rounded-2xl overflow-hidden bg-[#f5f2e8] border border-[#4a3728]/10 aspect-[4/5] max-h-[300px] w-full flex items-center justify-center">
                              {video.videoUrl.trim() ? (
                                <video
                                  key={`${video.videoUrl}-${video.posterUrl ?? ""}`}
                                  src={video.videoUrl}
                                  poster={video.posterUrl || undefined}
                                  controls
                                  muted
                                  playsInline
                                  className="w-full h-full object-contain bg-[#4a3728]/5"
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
            )}

            {/* PESTAÑA 2: SOBRE MÍ */}
            {activeTab === "about" && (
              <AboutTab
                about={siteContent.about}
                disabled={isSaving}
                uploadingKey={uploadingKey}
                onChange={(about) => setSiteContent((prev) => ({ ...prev, about }))}
                onUpload={(key, kind, file, onUrl) =>
                  void handleSharedUpload(key, kind, file, onUrl)
                }
              />
            )}

            {/* PESTAÑA 3: SERVICIOS */}
            {activeTab === "services" && (
              <ServicesTab
                services={siteContent.services}
                disabled={isSaving}
                uploadingKey={uploadingKey}
                onChange={(services) => setSiteContent((prev) => ({ ...prev, services }))}
                onUpload={(key, kind, file, onUrl) =>
                  void handleSharedUpload(key, kind, file, onUrl)
                }
              />
            )}

            {/* PESTAÑA 4: MARCAS Y LOGOS */}
            {activeTab === "brands" && (
              <BrandsTab
                brands={siteContent.brands}
                disabled={isSaving}
                uploadingKey={uploadingKey}
                onChange={(brands) => setSiteContent((prev) => ({ ...prev, brands }))}
                onUpload={(key, kind, file, onUrl) =>
                  void handleSharedUpload(key, kind, file, onUrl)
                }
              />
            )}

            {/* PESTAÑA 5: PORTAFOLIO */}
            {activeTab === "portfolio" && (
              <PortfolioTab
                items={siteContent.portfolio}
                disabled={isSaving}
                uploadingKey={uploadingKey}
                onChange={(portfolio) => setSiteContent((prev) => ({ ...prev, portfolio }))}
                onUpload={(key, kind, file, onUrl) =>
                  void handleSharedUpload(key, kind, file, onUrl)
                }
              />
            )}

            {/* PESTAÑA 6: CONTACTO Y BLOG */}
            {activeTab === "contact-blog" && (
              <ContactBlogTab
                contact={siteContent.contact}
                blog={siteContent.blog}
                social={siteContent.social}
                podcast={siteContent.podcast}
                disabled={isSaving}
                onContactChange={(contact) => setSiteContent((prev) => ({ ...prev, contact }))}
                onBlogChange={(blog) => setSiteContent((prev) => ({ ...prev, blog }))}
                onSocialChange={(social) => setSiteContent((prev) => ({ ...prev, social }))}
                onPodcastChange={(podcast) => setSiteContent((prev) => ({ ...prev, podcast }))}
              />
            )}

            {/* Barra inferior de guardado */}
            <div className="bg-white rounded-[1.5rem] p-6 border border-[#4a3728]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              {activeTab === "hero" ? (
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setVideos(getOrderedHeroVideos());
                  }}
                  disabled={isSaving || isAnyUploading}
                  className="text-sm text-[#4a3728]/70 hover:text-[#4a3728] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
                >
                  Restaurar videos locales por defecto
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {contentSource === "default" && (
                    <span className="text-xs px-3 py-1 rounded-lg bg-[#f5f2e8] text-[#4a3728]/75">
                      Usando valores por defecto (aún sin guardar en KV)
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setSiteContent(structuredClone(defaultSiteContent));
                    }}
                    disabled={isSaving || isAnyUploading}
                    className="text-sm text-[#4a3728]/70 hover:text-[#4a3728] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
                  >
                    Restaurar contenido por defecto
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handlePrimarySave}
                disabled={isSaving || isAnyUploading || isLoadingData}
                aria-busy={isSaving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium text-base transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Guardando cambios...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    {activeTab === "hero"
                      ? "Guardar videos en el sitio"
                      : "Guardar cambios en el sitio"}
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
