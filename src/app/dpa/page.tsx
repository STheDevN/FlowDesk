import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FileCode2 } from "lucide-react";

export default function DPAPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="flex items-center gap-2 mb-4 text-primary">
            <FileCode2 className="w-5 h-5" />
            <span className="text-xs font-mono uppercase font-bold tracking-wider">Compliance DPA</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tighter mb-4 text-white">Data Processing Addendum</h1>
          <p className="text-xs text-gray-500 mb-8 font-mono">Last Updated: May 2026</p>

          <div className="bg-card-bg border border-white/5 p-8 rounded-2xl prose prose-invert prose-sm max-w-none text-gray-300 space-y-6 leading-relaxed">
            <p>
              This Data Processing Addendum (&ldquo;DPA&rdquo;) governs the processing of personal data by FlowDesk Inc. on behalf of customers in accordance with GDPR, CCPA, and general compliance policies.
            </p>
            <div>
              <h3 className="text-white font-bold text-base mb-2">1. Scope and Roles</h3>
              <p className="text-sm">
                The Customer acts as the Data Controller, and FlowDesk acts as the Data Processor. FlowDesk processes data strictly under customer instruction.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">2. Processing Details</h3>
              <p className="text-sm">
                Processing covers meeting transcripts, voice data, code diffs, ticket descriptions, and metadata necessary for generating weekly summaries.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold text-base mb-2">3. Sub-processors</h3>
              <p className="text-sm">
                FlowDesk uses sub-processors (such as cloud hosting and AI models providers) to deliver transcription and summary capabilities. We maintain agreements with all sub-processors ensuring equivalent safety standards.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
