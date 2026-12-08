import { lazy, Suspense, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { SiteContentProvider } from "../context/SiteContentContext";
import Navbar from "../components/sections/Navbar";
import HeroSection from "../components/sections/HeroSection";
import AboutSection from "../components/sections/AboutSection";
import PortfolioSection from "../components/sections/PortfolioSection";
import ServicesSection from "../components/sections/ServicesSection";
import BrandsSection from "../components/sections/BrandsSection";
import BlogPodcastSection from "../components/sections/BlogPodcastSection";
import ContactSection from "../components/sections/ContactSection";
import Footer from "../components/sections/Footer";
import PrivacyPolicyModal from "../components/PrivacyPolicyModal";

const AdminPage = lazy(() => import("../pages/AdminPage"));
const PortfolioPage = lazy(() => import("../pages/PortfolioPage"));

function getNormalizedPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

function PageLoader({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif] flex items-center justify-center p-6">
      <div className="flex items-center gap-3 text-[#4a3728]/80">
        <Loader2 className="w-5 h-5 animate-spin text-[#7a8c35]" />
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [normalizedPath, setNormalizedPath] = useState<string>(getNormalizedPath);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => setNormalizedPath(getNormalizedPath());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  if (normalizedPath === "/estudio-aleja") {
    return (
      <Suspense fallback={<PageLoader label="Cargando panel de administración..." />}>
        <AdminPage />
      </Suspense>
    );
  }

  if (normalizedPath === "/portafolio") {
    return (
      <SiteContentProvider>
        <Suspense fallback={<PageLoader label="Cargando portafolio..." />}>
          <PortfolioPage />
        </Suspense>
      </SiteContentProvider>
    );
  }

  return (
    <SiteContentProvider>
      <div className="min-h-screen bg-[#f5f2e8] selection:bg-[#d4e8a0] selection:text-[#4a3728] font-['Poppins',_sans-serif] text-[#4a3728]">
        <Navbar />
        <main>
          <HeroSection />
          <AboutSection />
          <PortfolioSection />
          <ServicesSection />
          <BrandsSection />
          <BlogPodcastSection />
          <ContactSection onOpenPrivacy={() => setIsPrivacyOpen(true)} />
        </main>
        <Footer onOpenPrivacy={() => setIsPrivacyOpen(true)} />
        <PrivacyPolicyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
      </div>
    </SiteContentProvider>
  );
}
