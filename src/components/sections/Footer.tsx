import { Instagram, Leaf, Linkedin } from "lucide-react";
import { useSiteContent } from "../../context/SiteContentContext";
import { isHttpUrl } from "../../utils/navigation";
import { SpotifyIcon } from "../SpotifyIcon";

interface FooterProps {
  onOpenPrivacy: () => void;
}

export default function Footer({ onOpenPrivacy }: FooterProps) {
  const { content } = useSiteContent();
  const { social, podcast } = content;

  return (
    <footer className="bg-[#4a3728] text-[#f5f2e8] py-12 border-t border-black/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Leaf className="h-6 w-6 text-[#d4e8a0]" />
            <span className="font-['Fraunces',_serif] text-xl font-bold text-[#f5f2e8] tracking-tight">
              aleja_econsciente
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            {isHttpUrl(social.instagramUrl) && (
              <a
                href={social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Seguir en Instagram"
                aria-label="Instagram de aleja_econsciente"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <Instagram className="w-5 h-5" aria-hidden="true" />
                <span>Instagram</span>
              </a>
            )}
            {isHttpUrl(social.linkedinUrl) && (
              <a
                href={social.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Conectar en LinkedIn"
                aria-label="LinkedIn de Mónica Alejandra Jiménez Ome"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <Linkedin className="w-5 h-5" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
            )}
            {isHttpUrl(podcast.spotifyUrl) && (
              <a
                href={podcast.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Escuchar podcast en Spotify"
                aria-label="Podcast de aleja_econsciente en Spotify"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <SpotifyIcon className="w-5 h-5" />
                <span>Spotify</span>
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-[#f5f2e8]/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#f5f2e8]/65">
          <p>
            &copy; {new Date().getFullYear()} aleja_econsciente. Vida consciente, bienestar y
            naturaleza.
          </p>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-xs sm:text-sm text-[#f5f2e8]/75 hover:text-[#d4e8a0] underline underline-offset-4 transition-colors cursor-pointer"
          >
            Política de Privacidad (Ley 1581 de 2012)
          </button>
        </div>
      </div>
    </footer>
  );
}
