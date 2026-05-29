import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ShieldCheck } from "lucide-react";

export default function SecurityPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="flex items-center gap-2 mb-4 text-primary">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-mono uppercase font-bold tracking-wider">Security Architecture</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tighter mb-4 text-white">Security & Compliance</h1>
          <p className="text-xs text-gray-500 mb-8 font-mono">Last Updated: May 2026</p>

          <div className="bg-card-bg border border-white/5 p-8 rounded-2xl prose prose-invert prose-sm max-w-none text-gray-300 space-y-6 leading-relaxed">
            <p>
              FlowDesk enforces strict, enterprise-grade safety standards to keep your codebases, transcripts, and meeting summaries confidential.
            </p>
            <div>
              <h3 className="text-white font-bold text-base mb-2">1. Encryption Specs</h3>
              <p className="text-sm">
                All data is encrypted in transit using TLS 1.3 and at rest in our databases using AES-256 keys managed via AWS Key Management Service (KMS).
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">2. Token Siloing</h3>
              <p className="text-sm">
                Integrations (GitHub, Slack, Jira) store OAuth credentials in secret vaults with restricted access scopes, ensuring that keys are isolated.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">3. Zero-Retention LLM Pipes</h3>
              <p className="text-sm">
                Our models communicate with AI backends using custom enterprise agreements. Your code snippets, transcripts, or reports are never used by external providers for base model training or fine-tuning.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
