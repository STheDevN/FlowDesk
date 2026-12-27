import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Mic, CheckSquare, Sparkles, Video, Lock } from "lucide-react";
import Link from "next/link";

export default function MeetingAgentPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-semibold mb-6">
            <Mic className="w-3.5 h-3.5" /> Meeting-to-Action Agent
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            Never take meeting <br />
            <span className="text-gradient">notes ever again.</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-8">
            FlowDesk&apos;s AI-powered meeting agent ingests transcripts and audio recordings (plus authorized Teams transcripts where supported), extracts actionable items, and queues Jira &amp; Confluence updates for your approval.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/dashboard" className="bg-primary hover:bg-primary-hover text-black px-8 py-3.5 rounded-full font-semibold transition-colors">
              Try Meeting Agent
            </Link>
            <Link href="/#pricing" className="border border-white/10 hover:bg-white/5 text-white px-8 py-3.5 rounded-full font-medium transition-colors">
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Complete Lifecycle Automation</h2>
            <p className="text-gray-400 text-sm max-w-md mx-auto">
              From the moment the call starts until action items are closed, FlowDesk handles it.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card-bg border border-white/5 p-8 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <Video className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Flexible Ingestion</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Paste transcripts, upload audio recordings for Whisper transcription, or import authorized meeting transcripts where supported by your workspace.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-8 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Semantic Extraction</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Advanced NLP models extract decisions, action items, and technical notes, filtering out small talk and off-topic discussion.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-8 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <CheckSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Automated Ticket Sync</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Creates high-quality Jira issues and Confluence summary logs matching the team&apos;s terminology, complete with context.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-20 border-t border-white/5">
        <div className="container mx-auto px-6 max-w-4xl bg-gradient-to-r from-primary/5 via-white/[0.02] to-transparent border border-white/5 p-8 md:p-12 rounded-3xl flex flex-col md:flex-row items-center gap-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold mb-2">Security &amp; Consent First</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              OAuth tokens are encrypted at rest with AES-256-GCM, all OAuth callbacks verify CSRF state, and participant consent is confirmed before processing transcripts or audio.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
