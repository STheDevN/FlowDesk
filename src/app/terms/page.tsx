import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FileText } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="flex items-center gap-2 mb-4 text-primary">
            <FileText className="w-5 h-5" />
            <span className="text-xs font-mono uppercase font-bold tracking-wider">Legal Document</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tighter mb-4 text-white">Terms of Service</h1>
          <p className="text-xs text-gray-500 mb-8 font-mono">Last Updated: May 2026</p>

          <div className="bg-card-bg border border-white/5 p-8 rounded-2xl prose prose-invert prose-sm max-w-none text-gray-300 space-y-6 leading-relaxed">
            <p>
              By accessing or using the services provided by FlowDesk Inc. (&ldquo;FlowDesk&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), you agree to be bound by these Terms of Service. Please read them carefully.
            </p>
            <div>
              <h3 className="text-white font-bold text-base mb-2">1. Use of Services</h3>
              <p className="text-sm">
                You must provide accurate integration keys, calendar links, and calendar access to allow the FlowDesk meeting agent to join and record. You are responsible for ensuring that all meeting participants consent to recording.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">2. User Conduct & Content</h3>
              <p className="text-sm">
                You retain all rights to transcripts and repositories you import. You agree not to upload malicious scripts, copyrighted audio without authorization, or violating third-party privacy.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">3. Subscription & Billing</h3>
              <p className="text-sm">
                Subscriptions are billed on a recurring monthly or annual basis. You may cancel at any time. Refunds are governed by our billing guidelines.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
