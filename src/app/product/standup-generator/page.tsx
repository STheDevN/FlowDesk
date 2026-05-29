import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MessageSquare, Sparkles, Hash, Briefcase, Users, Clock, AlertTriangle, CheckSquare } from "lucide-react";
import Link from "next/link";

export default function StandupGeneratorPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-purple-500/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/20 bg-purple-500/5 text-purple-400 text-xs font-semibold mb-6">
            <MessageSquare className="w-3.5 h-3.5" /> Standup Generator
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            One rough note input.<br />
            <span className="text-purple-400">Seven perfect updates.</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-8">
            Write down your raw thoughts, blockers, and ticket IDs once. Our Standup Generator generates updates custom-tailored for Slack channels, direct managers, clients, QA teams, and escalations.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/dashboard/standup" className="bg-primary hover:bg-primary-hover text-black px-8 py-3.5 rounded-full font-semibold transition-colors">
              Try Standup Generator
            </Link>
            <Link href="/#pricing" className="border border-white/10 hover:bg-white/5 text-white px-8 py-3.5 rounded-full font-medium transition-colors">
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Details Grid */}
      <section className="py-20 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Audience Filtering & Context Alignment</h2>
            <p className="text-gray-400 text-sm max-w-md mx-auto">
              Different stakeholders need different information. FlowDesk applies custom rules to structure your updates.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            <div className="bg-card-bg border border-white/5 p-6 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 text-green-400 flex items-center justify-center mb-4">
                <Hash className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1">Slack Standup</h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Emoji-friendly, standard scrum syntax (Done, Today, Blocked) designed for dev-team channels.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-6 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4">
                <Briefcase className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1">Manager Update</h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Focuses on milestones, ETAs, and dependency details. Structured for manager direct messages.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-6 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center mb-4">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1">Client Message</h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Strips internal terminology, database jargon, and details that clients do not need, focusing on product value.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-6 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center mb-4">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base mb-1">Escalation</h3>
              <p className="text-gray-400 text-xs leading-relaxed">
                Urgent, action-oriented messages explaining dependencies to infrastructure, design, or security teams.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
