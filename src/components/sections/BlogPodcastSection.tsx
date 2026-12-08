import { BookOpen, ExternalLink, Headphones } from "lucide-react";
import { useSiteContent } from "../../context/SiteContentContext";
import { isHttpUrl } from "../../utils/navigation";
import { SpotifyIcon } from "../SpotifyIcon";

export default function BlogPodcastSection() {
  const { content } = useSiteContent();
  const { underConstruction, title, message } = content.blog;
  const { podcast } = content;
  const hasSpotifyLink = isHttpUrl(podcast.spotifyUrl);

  return (
    <section id="blog" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={
            podcast.enabled
              ? "grid md:grid-cols-2 gap-6 items-stretch"
              : "max-w-3xl mx-auto"
          }
        >
          {podcast.enabled && (
            <article className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-[#4a3728]/10 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-5">
                  <Headphones className="w-4 h-4 text-[#7a8c35]" aria-hidden="true" />
                  <span>Podcast · Spotify</span>
                </div>
                <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
                  {podcast.title}
                </h2>
                <p className="text-[#4a3728]/80 text-base sm:text-lg leading-relaxed mb-8">
                  {podcast.description}
                </p>
              </div>

              <div>
                {hasSpotifyLink ? (
                  <a
                    href={podcast.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium text-base transition-colors"
                  >
                    <SpotifyIcon className="w-5 h-5" />
                    <span>Escuchar en Spotify</span>
                    <ExternalLink className="w-4 h-4 opacity-85" aria-hidden="true" />
                  </a>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#f5f2e8] border border-[#4a3728]/15 text-[#4a3728]/60 font-medium text-base cursor-not-allowed select-none"
                  >
                    <SpotifyIcon className="w-5 h-5 text-[#7a8c35]/70" />
                    <span>Muy pronto en Spotify</span>
                  </span>
                )}
              </div>
            </article>
          )}

          <article className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-[#4a3728]/10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-5">
                <BookOpen className="w-4 h-4 text-[#7a8c35]" aria-hidden="true" />
                <span>
                  {underConstruction ? "Blog · En construcción" : "Historias y artículos"}
                </span>
              </div>
              <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
                {title}
              </h2>
              <p className="text-[#4a3728]/80 text-base sm:text-lg leading-relaxed">{message}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
