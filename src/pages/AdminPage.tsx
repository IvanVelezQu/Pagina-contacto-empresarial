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
} from "lucide-react";
import {
  fetchHeroVideos,
  getOrderedHeroVideos,
  type HeroVideo,
} from "../data/heroVideos";

const MIN_VIDEOS = 1;
const MAX_VIDEOS = 6;
const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_POSTER_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"];
const ALLOWED_POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface UploadState {
  kind: "video" | "poster";
  progress: number;
}

interface FeedbackState {
  type: "success" | "error";
  message: string;
}

function uploadMediaWithProgress(
  file: File,
  kind: "video" | "poster",
  onProgress: (percent: number) => void,
): Promise<{ ok: boolean; url?: string; message?: string; status: number }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", kind);

    xhr.open("POST", "/api/admin/upload", true);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      onProgress(100);
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          ok?: boolean;
          url?: string;
          message?: string;
        };
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300 && Boolean(parsed.ok && parsed.url),
          url: parsed.url,
          message: parsed.message,
          status: xhr.status,
        });
      } catch {
        resolve({
          ok: false,
          message: "Respuesta inesperada del servidor al subir el archivo.",
          status: xhr.status,
        });
      }
    };

    xhr.onerror = () => {
      resolve({
        ok: false,
        message: "Error de red al subir el archivo. Verifica tu conexión e inténtalo de nuevo.",
        status: 0,
      });
    };

    xhr.send(formData);
  });
}

function generateVideoId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `hero-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `hero-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function AdminPage() {
  const [authStatus, setAuthStatus] = useState<"checking" | "authenticated" | "unauthenticated">(
    "checking",
  );
  const [adminEmail, setAdminEmail] = useState<string>("");

  // Estado del formulario de login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Estado del gestor de videos
  const [videos, setVideos] = useState<HeroVideo[]>([]);
  const [videosSource, setVideosSource] = useState<"kv" | "fallback">("fallback");
  const [isLoadingVideos, setIsLoadingVideos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [uploadingById, setUploadingById] = useState<Record<string, UploadState | undefined>>({});

  const loadVideos = async () => {
    setIsLoadingVideos(true);
    try {
      const result = await fetchHeroVideos();
      setVideos(result.videos);
      setVideosSource(result.source);
    } finally {
      setIsLoadingVideos(false);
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
          await loadVideos();
          return;
        }
      } catch {
        // Si falla la comprobación, mostramos la pantalla de inicio de sesión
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
      await loadVideos();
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
      setFeedback(null);
      setAuthStatus("unauthenticated");
    }
  };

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
        id: generateVideoId(),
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

  const handleFileUpload = async (
    videoId: string,
    kind: "video" | "poster",
    file: File | undefined,
  ) => {
    if (!file) return;
    setFeedback(null);

    if (kind === "video") {
      if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
        setFeedback({
          type: "error",
          message: "Formato de video no permitido. Solo se aceptan archivos MP4 o WebM.",
        });
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setFeedback({
          type: "error",
          message: "El video supera el límite máximo permitido de 30 MB.",
        });
        return;
      }
    } else {
      if (!ALLOWED_POSTER_TYPES.includes(file.type)) {
        setFeedback({
          type: "error",
          message: "Formato de portada no permitido. Usa JPG, PNG o WebP.",
        });
        return;
      }
      if (file.size > MAX_POSTER_BYTES) {
        setFeedback({
          type: "error",
          message: "La imagen de portada supera el límite máximo permitido de 5 MB.",
        });
        return;
      }
    }

    setUploadingById((prev) => ({
      ...prev,
      [videoId]: { kind, progress: 5 },
    }));

    const result = await uploadMediaWithProgress(file, kind, (progress) => {
      setUploadingById((prev) => ({
        ...prev,
        [videoId]: { kind, progress },
      }));
    });

    setUploadingById((prev) => {
      const next = { ...prev };
      delete next[videoId];
      return next;
    });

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

    updateVideoField(videoId, kind === "video" ? "videoUrl" : "posterUrl", result.url);
    setFeedback({
      type: "success",
      message:
        kind === "video"
          ? "Video subido correctamente. Recuerda presionar «Guardar cambios en el sitio» para publicarlo."
          : "Imagen de portada subida correctamente. Recuerda guardar los cambios.",
    });
  };

  const handleSaveVideos = async () => {
    setFeedback(null);

    if (videos.length < MIN_VIDEOS || videos.length > MAX_VIDEOS) {
      setFeedback({
        type: "error",
        message: `Debes configurar entre ${MIN_VIDEOS} y ${MAX_VIDEOS} videos.`,
      });
      return;
    }

    const sanitizedPayload = videos.map((video, idx) => ({
      id: video.id.trim() || generateVideoId(),
      title: video.title.trim(),
      videoUrl: video.videoUrl.trim(),
      posterUrl: (video.posterUrl ?? "").trim(),
      order: idx + 1,
    }));

    const invalidItem = sanitizedPayload.find((v) => !v.title || !v.videoUrl);
    if (invalidItem) {
      setFeedback({
        type: "error",
        message: "Todos los videos deben tener un título y una URL de video válida antes de guardar.",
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
          message: data.message || "No se pudieron guardar los cambios en el sitio.",
        });
        return;
      }

      if (Array.isArray(data.videos)) {
        setVideos(data.videos);
      }
      setVideosSource("kv");
      setFeedback({
        type: "success",
        message: data.message || "Cambios guardados y publicados en el sitio.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Error de conexión al guardar los cambios. Inténtalo nuevamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const restoreDefaultVideos = () => {
    setFeedback(null);
    setVideos(getOrderedHeroVideos());
  };

  const isAnyUploading = Object.keys(uploadingById).length > 0;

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
              Gestiona los videos destacados del carrusel principal.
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
                className="w-full py-3.5 bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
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
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Leaf className="w-6 h-6 text-[#7a8c35]" />
            <div>
              <span className="font-['Fraunces',_serif] text-lg sm:text-xl font-bold text-[#4a3728] block leading-tight">
                aleja_econsciente
              </span>
              <span className="text-xs text-[#4a3728]/65">
                Panel Administrador{adminEmail ? ` · ${adminEmail}` : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#4a3728]/20 text-[#4a3728] hover:bg-[#d4e8a0]/30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Ver sitio</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Encabezado y estado */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
              <Film className="w-3.5 h-3.5" />
              Carrusel del Hero · {videos.length} de {MAX_VIDEOS} videos
            </div>
            <h1 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
              Gestión de videos
            </h1>
            <p className="text-[#4a3728]/75 text-sm sm:text-base mt-1.5">
              Se recomiendan 3 videos (mínimo {MIN_VIDEOS}, máximo {MAX_VIDEOS}). Sube archivos MP4
              o WebM (máx. 30 MB) y portadas JPG, PNG o WebP (máx. 5 MB), o pega una URL HTTPS.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {videosSource === "fallback" && (
              <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-[#4a3728]/15 text-xs text-[#4a3728]/75">
                Mostrando videos locales por defecto (aún sin guardar en KV)
              </span>
            )}
            <button
              type="button"
              onClick={addVideo}
              disabled={videos.length >= MAX_VIDEOS || isSaving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar video
            </button>
          </div>
        </div>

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

        {isLoadingVideos ? (
          <div className="bg-white rounded-[2rem] p-12 border border-[#4a3728]/10 flex items-center justify-center gap-3 text-[#4a3728]/75">
            <Loader2 className="w-5 h-5 animate-spin text-[#7a8c35]" />
            <span>Cargando videos actuales...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {videos.map((video, index) => {
              const uploadState = uploadingById[video.id];
              const isUploadingThis = Boolean(uploadState);

              return (
                <article
                  key={video.id}
                  className="bg-white rounded-[1.5rem] p-6 sm:p-7 shadow-sm border border-[#4a3728]/10"
                >
                  {/* Cabecera de tarjeta */}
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
                        className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveVideo(index, 1)}
                        disabled={index === videos.length - 1 || isSaving}
                        aria-label={`Bajar video ${index + 1}`}
                        className="p-2 rounded-lg border border-[#4a3728]/15 text-[#4a3728] hover:bg-[#f5f2e8] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeVideo(video.id)}
                        disabled={videos.length <= MIN_VIDEOS || isSaving || isUploadingThis}
                        aria-label={`Eliminar video ${index + 1}`}
                        className="p-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    {/* Campos de edición */}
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
                          onChange={(e) => updateVideoField(video.id, "title", e.target.value)}
                          placeholder="Ej. Campaña de turismo comunitario"
                          className="w-full px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] focus:border-transparent outline-none bg-[#f5f2e8]/30 text-sm"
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
                            onChange={(e) => updateVideoField(video.id, "videoUrl", e.target.value)}
                            placeholder="https://... o /videos/01.mp4"
                            className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] focus:border-transparent outline-none bg-[#f5f2e8]/30 text-sm"
                          />
                          <label
                            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-sm font-medium transition-colors shrink-0 ${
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
                                void handleFileUpload(video.id, "video", file);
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
                            className="flex-1 px-4 py-2.5 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] focus:border-transparent outline-none bg-[#f5f2e8]/30 text-sm"
                          />
                          <label
                            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#4a3728]/25 text-[#4a3728] text-sm font-medium transition-colors shrink-0 ${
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
                                void handleFileUpload(video.id, "poster", file);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Barra de progreso de subida */}
                      {uploadState && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-xs text-[#4a3728]/80">
                            <span className="inline-flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7a8c35]" />
                              Subiendo {uploadState.kind === "video" ? "video" : "portada"} a R2...
                            </span>
                            <span className="font-medium">{uploadState.progress}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#f5f2e8] overflow-hidden">
                            <div
                              className="h-full bg-[#7a8c35] transition-all duration-200"
                              style={{ width: `${uploadState.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Vista previa del video */}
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
        )}

        {/* Acciones finales */}
        <div className="bg-white rounded-[1.5rem] p-6 border border-[#4a3728]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={restoreDefaultVideos}
            disabled={isSaving || isAnyUploading}
            className="text-sm text-[#4a3728]/70 hover:text-[#4a3728] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
          >
            Restaurar videos locales por defecto
          </button>

          <button
            type="button"
            onClick={handleSaveVideos}
            disabled={isSaving || isAnyUploading || isLoadingVideos}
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
                Guardar cambios en el sitio
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
