import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Image, FileText, Download, Share2, Mail } from "lucide-react";
import Link from "next/link";

export default function PressPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            Press & Media Kit
          </h1>
          <p className="text-lg text-gray-400 max-w-xl mx-auto mb-8">
            Get official logos, color guidelines, and media assets, or contact our communication team.
          </p>
        </div>
      </section>

      {/* Brand Assets */}
      <section className="py-12 pb-24 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Press Releases */}
            <div className="bg-card-bg border border-white/5 p-6 rounded-2xl">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" /> Recent Press Releases
              </h3>
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] text-gray-500 font-mono">April 15, 2026</span>
                  <h4 className="text-sm font-semibold text-white hover:text-primary transition-colors cursor-pointer mt-0.5">FlowDesk emerges from stealth to automate developer syncs</h4>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 font-mono">May 08, 2026</span>
                  <h4 className="text-sm font-semibold text-white hover:text-primary transition-colors cursor-pointer mt-0.5">FlowDesk launches new client-safe standup features</h4>
                </div>
              </div>
            </div>

            {/* Media Resources */}
            <div className="bg-card-bg border border-white/5 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Image className="w-5 h-5 text-primary" /> Brand Kit & Resources
                </h3>
                <p className="text-gray-400 text-xs leading-relaxed mb-6">
                  Download high-resolution PNG, SVG logos, and official typography sheets for publication uses.
                </p>
              </div>
              <button className="bg-primary hover:bg-primary-hover text-black font-semibold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors">
                Download Press Kit (ZIP, 14MB) <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
