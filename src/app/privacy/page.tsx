import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Shield } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="flex items-center gap-2 mb-4 text-primary">
            <Shield className="w-5 h-5" />
            <span className="text-xs font-mono uppercase font-bold tracking-wider">Privacy Policy</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tighter mb-4 text-white">Privacy Policy</h1>
          <p className="text-xs text-gray-500 mb-8 font-mono">Last Updated: May 2026</p>

          <div className="bg-card-bg border border-white/5 p-8 rounded-2xl prose prose-invert prose-sm max-w-none text-gray-300 space-y-6 leading-relaxed">
            <p>
              Your privacy is extremely important to us. FlowDesk Inc. (&ldquo;FlowDesk&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) built this application to help engineering teams automate meeting summaries, updates, and ticketing. This document describes how we collect, use, and process your data.
            </p>
            <div>
              <h3 className="text-white font-bold text-base mb-2">1. Information We Collect</h3>
              <p className="text-sm">
                We collect transcription files, audio tracks (only when recorded via integrations), calendar dates, Git user details (when linked), and ticket metadata necessary to automate status reporting.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">2. How We Use Data</h3>
              <p className="text-sm">
                We process your data strictly to extract action items, technical tickets, and summarize status. We do NOT sell your data or use your transcripts to train public AI models.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">3. Security Posture</h3>
              <p className="text-sm">
                All data is encrypted in transit and at rest using industry-standard protocols. Refer to our Security page for complete details.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
