import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FileText, GitBranch, Sparkles, Code, CheckCircle, TrendingUp, BarChart2, Star } from "lucide-react";
import Link from "next/link";

export default function ImpactReporterPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-blue-500/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/5 text-blue-400 text-xs font-semibold mb-6">
            <FileText className="w-3.5 h-3.5" /> Weekly Impact Reporter
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            Your work speaks for itself.<br />
            <span className="text-blue-400">We just make it louder.</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-8">
            FlowDesk aggregates your Git commits, pull requests, Jira statuses, and Slack logs to compile professional summaries. Perfect for weekly rollups, status updates, and promotion packets.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/dashboard" className="bg-primary hover:bg-primary-hover text-black px-8 py-3.5 rounded-full font-semibold transition-colors">
              Try Impact Reporter
            </Link>
            <Link href="/#pricing" className="border border-white/10 hover:bg-white/5 text-white px-8 py-3.5 rounded-full font-medium transition-colors">
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-6">Aggregate, Analyze, and Showcase</h2>
              <p className="text-gray-300 text-sm leading-relaxed mb-6">
                Developers spend hours every month recalling what they built for performance reviews and status syncs. The Impact Reporter does the heavy lifting for you by scanning your digital footprint across multiple channels.
              </p>
              
              <div className="space-y-4">
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-400 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-white text-sm">Commit & PR Synthesis</h4>
                    <p className="text-gray-400 text-xs mt-1">Converts raw Git diff summaries into readable business impact logs.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-400 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-white text-sm">Cross-Functional Context</h4>
                    <p className="text-gray-400 text-xs mt-1">Notes client help chats, Slack troubleshooting, and reviewer activities.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-400 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-white text-sm">Leveling Rubric Mapping</h4>
                    <p className="text-gray-400 text-xs mt-1">Aligns deliverables to junior, senior, or staff engineer requirements.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative bg-card-bg border border-white/10 p-6 rounded-2xl shadow-xl">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/5">
                <GitBranch className="w-5 h-5 text-gray-400" />
                <span className="text-xs font-semibold text-gray-300 font-mono">Activity Footprint Engine</span>
              </div>
              <div className="space-y-4">
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">GitHub Commits</span>
                  <p className="text-xs text-gray-400 mt-1 font-mono">feat(api): refactored Stripe webhook routes to fix race conditions</p>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-[10px] text-green-400 font-bold uppercase tracking-wider">Jira Issues</span>
                  <p className="text-xs text-gray-400 mt-1 font-mono">BE-103: Stripe webhook integration (Closed / Deployed)</p>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Slack Activity</span>
                  <p className="text-xs text-gray-400 mt-1 font-mono">Discussed Stripe webhook retry logic with DevOps in #infra-sync</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
