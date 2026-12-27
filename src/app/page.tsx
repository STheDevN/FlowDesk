import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRight, CheckCircle2, ChevronRight, Mic, Play, FileText, CheckSquare, Sparkles, Code, MessageSquare, Terminal } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen pt-16">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-50 pointer-events-none" />
        
        <div className="container mx-auto px-6 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm text-sm font-medium mb-8">
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
            AI-powered <span className="text-gray-400">| B2B VS Enterprise IT panel</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 max-w-4xl">
            Your meetings work. <br />
            <span className="text-gradient">Now make them matter.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mb-10">
            FlowDesk turns meeting transcripts, audio recordings, and rough notes into approved Jira tickets, Confluence docs, Slack updates, and weekly impact reports — so your team focuses on shipping, not documenting.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link href="/dashboard" className="bg-primary hover:bg-primary-hover text-black px-8 py-3.5 rounded-full font-semibold transition-colors flex items-center gap-2">
              Start for free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/dashboard/simulate" className="px-8 py-3.5 rounded-full font-medium text-white hover:bg-white/5 transition-colors flex items-center gap-2">
              See how it works <Play className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="py-12">
        <div className="container mx-auto px-6">
          <div className="text-center mb-8">
            <p className="text-sm font-semibold text-gray-500 tracking-widest uppercase mb-4">Trusted by Engineering Teams At</p>
            <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12 opacity-50 grayscale">
              <span className="text-xl font-bold">Vercel</span>
              <span className="text-xl font-bold">GitHub</span>
              <span className="text-xl font-bold">Square</span>
              <span className="text-xl font-bold">Codecademy</span>
              <span className="text-xl font-bold">Webflow</span>
            </div>
          </div>
          
          <div className="mt-16 relative max-w-5xl mx-auto rounded-2xl border border-white/10 bg-card-bg shadow-2xl overflow-hidden backdrop-blur-sm">
            {/* Fake macOS Window Header */}
            <div className="h-10 border-b border-white/5 flex items-center px-4 gap-2 bg-black/40">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>
              <div className="mx-auto text-xs text-gray-500 flex items-center gap-2">
                flowdesk.app - Dashboard
              </div>
            </div>
            
            {/* Dashboard Mockup Content */}
            <div className="p-8 grid md:grid-cols-4 gap-8">
              {/* Sidebar */}
              <div className="hidden md:flex flex-col gap-6 border-r border-white/5 pr-6">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Workspace</div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium">
                    <Terminal className="w-4 h-4" /> Dashboard
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 text-sm transition-colors">
                    <Mic className="w-4 h-4" /> Action Items
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 text-sm transition-colors">
                    <FileText className="w-4 h-4" /> Reports
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 text-sm transition-colors">
                    <CheckSquare className="w-4 h-4" /> Standups
                  </div>
                </div>
              </div>
              
              {/* Main Content */}
              <div className="md:col-span-3 space-y-8">
                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border border-white/5 bg-black/20">
                    <div className="text-xs text-gray-500 mb-1">Meetings this week</div>
                    <div className="text-2xl font-semibold text-primary">14</div>
                    <div className="text-xs text-gray-600 mt-1">4.2h saved on notes</div>
                  </div>
                  <div className="p-4 rounded-xl border border-white/5 bg-black/20">
                    <div className="text-xs text-gray-500 mb-1">Action items captured</div>
                    <div className="text-2xl font-semibold text-primary">47</div>
                    <div className="text-xs text-gray-600 mt-1">Across 8 meetings</div>
                  </div>
                  <div className="p-4 rounded-xl border border-white/5 bg-black/20">
                    <div className="text-xs text-gray-500 mb-1">Hours saved</div>
                    <div className="text-2xl font-semibold text-primary">8.4h</div>
                    <div className="text-xs text-gray-600 mt-1">Saved per run week</div>
                  </div>
                </div>
                
                {/* Tables Row */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-white/5 bg-black/20 p-5">
                    <h3 className="text-sm font-medium mb-4 flex items-center justify-between">
                      Recent Actions
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0"></div>
                        <div>
                          <p className="text-sm text-gray-300"><span className="text-white font-medium">Sprint planning summary</span> generated - Jira tickets</p>
                          <p className="text-xs text-gray-500 mt-0.5">2 mins ago</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0"></div>
                        <div>
                          <p className="text-sm text-gray-300"><span className="text-white font-medium">Weekly report</span> sent to manager - Email logs</p>
                          <p className="text-xs text-gray-500 mt-0.5">1 hour ago</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 shrink-0"></div>
                        <div>
                          <p className="text-sm text-gray-300"><span className="text-white font-medium">Standup</span> posted to #dev-team - Slack</p>
                          <p className="text-xs text-gray-500 mt-0.5">4 hours ago</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="rounded-xl border border-white/5 bg-black/20 p-5">
                    <h3 className="text-sm font-medium mb-4 flex items-center justify-between">
                      Open Jira Tickets
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-gray-500">FE-124</span>
                          <span className="text-sm text-gray-300">API refactor</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-green-500/20 text-green-400">Todo</span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-gray-500">BE-892</span>
                          <span className="text-sm text-gray-300">Auth bug fix</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">In Progress</span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-gray-500">FE-129</span>
                          <span className="text-sm text-gray-300">Dashboard UI</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">In Progress</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Fade out bottom of dashboard */}
            <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-card-bg to-transparent pointer-events-none"></div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 border-t border-white/5">
        <div className="container mx-auto px-6 text-center">
          <p className="text-primary text-sm font-bold tracking-widest uppercase mb-4">Why Teams Love It</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-16">Real numbers,<br />real time saved</h2>
          
          <div className="grid md:grid-cols-3 gap-12 max-w-4xl mx-auto">
            <div>
              <div className="text-5xl md:text-6xl font-bold text-gradient mb-4">8.4h</div>
              <p className="text-gray-400 text-sm font-medium">Saved per engineer per week</p>
            </div>
            <div>
              <div className="text-5xl md:text-6xl font-bold text-gradient mb-4">94%</div>
              <p className="text-gray-400 text-sm font-medium">Of action items captured automatically</p>
            </div>
            <div>
              <div className="text-5xl md:text-6xl font-bold text-gradient mb-4">3x</div>
              <p className="text-gray-400 text-sm font-medium">Faster performance review prep</p>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Features Section */}
      <section id="features" className="py-24 bg-black/30 border-t border-white/5">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-primary text-sm font-bold tracking-widest uppercase mb-4">Three Products. One Platform.</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Everything your<br />team hates doing,<br />automated.</h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              From sprint planning to promotion packets — FlowDesk handles the documentation so your engineers can stay in flow.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {/* Feature 1 */}
            <div className="p-8 rounded-2xl border border-white/5 bg-card-bg hover:bg-white/[0.05] transition-colors group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 text-primary">
                <Mic className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">Meeting-to-Action Agent</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                Ingest transcripts or audio recordings. FlowDesk summarizes discussions, extracts action items, and queues Jira tickets, Confluence docs, and Slack updates for human approval.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Zoom</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Teams</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Jira</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Confluence</span>
              </div>
            </div>
            
            {/* Feature 2 */}
            <div className="p-8 rounded-2xl border border-white/5 bg-card-bg hover:bg-white/[0.05] transition-colors group">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-6 text-blue-400">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 group-hover:text-blue-400 transition-colors">Weekly Impact Reporter</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                Pulls your Git commits, PRs, Jira activity, meetings, and Slack messages. Generates beautiful status reports, quarterly summaries, and promotion packets — automatically.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">GitHub</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">GitLab</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Slack</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Jira</span>
              </div>
            </div>
            
            {/* Feature 3 */}
            <div className="p-8 rounded-2xl border border-white/5 bg-card-bg hover:bg-white/[0.05] transition-colors group">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-6 text-purple-400">
                <CheckSquare className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 group-hover:text-purple-400 transition-colors">Standup Generator</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-6">
                Takes your rough notes, blockers, and ticket IDs. AI manager updates, client-safe messages, dev comments, public delay messages, and escalations — tuned to your audience.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Jira</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">GitHub</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Slack</span>
                <span className="text-[10px] font-medium px-2 py-1 rounded bg-white/5 border border-white/10 text-gray-300">Trello</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive 1 */}
      <section className="py-24 border-t border-white/5 overflow-hidden">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center gap-16 max-w-6xl">
          <div className="flex-1">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Never take<br />meeting notes again.</h2>
            <p className="text-gray-400 text-lg mb-8">
              FlowDesk&apos;s bot joins your meeting, listens, and within minutes delivers a full summary, action items with owners, Jira tickets created, and a Confluence page written — all without you lifting a finger.
            </p>
            
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="mt-1 bg-primary/20 text-primary p-1.5 rounded-full h-fit">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Smart action item detection</h4>
                  <p className="text-sm text-gray-400">Assigns owners, due dates, and priority automatically.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="mt-1 bg-primary/20 text-primary p-1.5 rounded-full h-fit">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Jira tickets on autopilot</h4>
                  <p className="text-sm text-gray-400">Creates full update/epics from discussion context.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="mt-1 bg-primary/20 text-primary p-1.5 rounded-full h-fit">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Follow-up email written & sent</h4>
                  <p className="text-sm text-gray-400">Delivers to all attendees before they leave the meeting.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex-1 w-full">
            <div className="relative rounded-2xl border border-white/10 bg-card-bg p-6 shadow-2xl">
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">Bot</div>
                  <div className="bg-white/5 rounded-2xl rounded-tl-none p-4 text-sm border border-white/5">
                    <p className="font-medium text-white mb-2">Meeting Summarized</p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-green-400"><CheckSquare className="w-4 h-4" /> 3 Action items created</div>
                      <div className="flex items-center gap-2 text-blue-400"><Code className="w-4 h-4" /> 2 Jira Tickets created</div>
                      <div className="flex items-center gap-2 text-purple-400"><FileText className="w-4 h-4" /> Confluence page updated</div>
                    </div>
                  </div>
                </div>
                
                <div className="pl-11 space-y-3">
                  <div className="p-3 rounded-lg border border-white/5 bg-black/40 flex items-center justify-between text-sm">
                    <span className="text-gray-300">API refactor scoping</span>
                    <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">BE-892</span>
                  </div>
                  <div className="p-3 rounded-lg border border-white/5 bg-black/40 flex items-center justify-between text-sm">
                    <span className="text-gray-300">Auth bug fix details</span>
                    <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">BE-893</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive 2 */}
      <section className="py-24 border-t border-white/5 bg-black/30">
        <div className="container mx-auto px-6 flex flex-col-reverse md:flex-row items-center gap-16 max-w-6xl">
          <div className="flex-1 w-full">
            <div className="relative rounded-2xl border border-white/10 bg-card-bg p-6 shadow-2xl">
              <div className="flex items-center gap-2 mb-6 pb-4 border-b border-white/5">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="font-semibold text-sm">Weekly Impact Report - Alice</span>
              </div>
              <div className="space-y-5">
                <div>
                  <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                    <Code className="w-4 h-4 text-blue-400" /> Shipped this week
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1.5 pl-6 list-disc marker:text-gray-600">
                    <li>Merged 6 PRs (1.2k lines changed)</li>
                    <li>Closed 4 Jira tickets in highly priority</li>
                    <li>Built API integration endpoint for Stripe</li>
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-purple-400" /> Cross-functional impact
                  </h4>
                  <ul className="text-sm text-gray-400 space-y-1.5 pl-6 list-disc marker:text-gray-600">
                    <li>Resolved 12 PQs for Client Success</li>
                    <li>Conducted 3 code reviews for Juniors</li>
                    <li>Led tech sync for Q3 planning</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1">
            <p className="text-blue-400 text-sm font-bold tracking-widest uppercase mb-4">Feature 02</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">Your work speaks for itself. We just make it louder.</h2>
            <p className="text-gray-400 text-lg mb-8">
              FlowDesk analyzes your entire digital footprint — code, tickets, meetings, messages — and turns it into structured impact narratives your manager and skip-level will actually read.
            </p>
            
            <div className="space-y-6">
              <div className="flex gap-4 items-start">
                <div className="mt-1 bg-blue-500/20 text-blue-400 p-1.5 rounded-md h-fit">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Weekly & quarterly reports</h4>
                  <p className="text-sm text-gray-400">Auto-summarizes commits, tickets & reviews.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="mt-1 bg-purple-500/20 text-purple-400 p-1.5 rounded-md h-fit">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Promotion packet generator</h4>
                  <p className="text-sm text-gray-400">Lines up your work to leveling rubrics to prove impact.</p>
                </div>
              </div>
              <div className="flex gap-4 items-start">
                <div className="mt-1 bg-green-500/20 text-green-400 p-1.5 rounded-md h-fit">
                  <Terminal className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Connects GitHub, Jira, Slack</h4>
                  <p className="text-sm text-gray-400">Zero data entry needed, all PR data processed.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive 3 */}
      <section className="py-24 border-t border-white/5">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center gap-16 max-w-6xl">
          <div className="flex-1">
            <p className="text-purple-400 text-sm font-bold tracking-widest uppercase mb-4">Feature 03</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">One input. Seven outputs. Zero stress.</h2>
            <p className="text-gray-400 text-lg mb-8">
              Feed your rough notes and blockers once. FlowDesk generates a daily standup, manager update, client message, Jira comment, delay message, and escalation — each tuned for its audience.
            </p>
            
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="mt-1 text-purple-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">7 formats from 1 input</h4>
                  <p className="text-sm text-gray-400">Standup, manager, client, Jira, delay, escalation.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="mt-1 text-purple-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Client-safe filtering</h4>
                  <p className="text-sm text-gray-400">Strips internal jargon, focuses on deliverables.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="mt-1 text-purple-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white mb-1">Weekly rollup built-in</h4>
                  <p className="text-sm text-gray-400">Daily inputs auto-aggregate into weekly report.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex-1 w-full">
             <div className="relative rounded-2xl border border-white/10 bg-card-bg p-6 shadow-2xl">
               <div className="mb-4">
                 <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider font-semibold">Input</p>
                 <div className="p-3 bg-black/40 border border-white/5 rounded-lg text-sm text-gray-300">
                   Finished the API endpoints. Testing caching today, fixing bug #134 on auth. Blocked on staging env config — waiting on DevOps. Should ship EOD.
                 </div>
               </div>
               
               <div className="relative py-4 flex items-center justify-center">
                 <div className="absolute left-1/2 -translate-x-1/2 w-px h-full bg-gradient-to-b from-purple-500/50 to-transparent"></div>
                 <div className="relative z-10 bg-[#030508] border border-white/10 px-3 py-1 text-xs rounded-full text-gray-400">Generating 3 Formats</div>
               </div>

               <div className="space-y-4 mt-2">
                 <div>
                   <p className="text-xs text-green-400 mb-1 font-medium flex items-center gap-1">Slack Standup</p>
                   <div className="p-3 bg-black/40 border border-white/5 rounded-lg text-xs text-gray-300 flex gap-2">
                     ✅ Done: API endpoints 🚧 Today: Auth bug (#134) & testing 🛑 Blocked: Staging env config (DevOps)
                   </div>
                 </div>
                 <div>
                   <p className="text-xs text-blue-400 mb-1 font-medium flex items-center gap-1">Manager Update</p>
                   <div className="p-3 bg-black/40 border border-white/5 rounded-lg text-xs text-gray-300">
                     Completed API endpoints. Will finish testing & auth bugfix today. Pushing release to EOD due to DevOps dependency on staging.
                   </div>
                 </div>
                 <div>
                   <p className="text-xs text-orange-400 mb-1 font-medium flex items-center gap-1">Public Delay Message</p>
                   <div className="p-3 bg-black/40 border border-white/5 rounded-lg text-xs text-gray-300">
                     Update: We are on track for feature release today. Final testing is pending environment configuration from our infrastructure team. ETA: EOD.
                   </div>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="reviews" className="py-24 bg-black/30 border-t border-white/5">
         <div className="container mx-auto px-6">
           <div className="text-center mb-16">
             <p className="text-primary text-sm font-bold tracking-widest uppercase mb-4">What Teams Are Saying</p>
             <h2 className="text-4xl md:text-5xl font-bold">Built by engineers,<br />loved by everyone</h2>
           </div>
           
           <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
             <div className="p-8 rounded-2xl border border-white/5 bg-card-bg flex flex-col justify-between">
               <div>
                 <div className="flex gap-1 text-primary mb-6">
                   {[1,2,3,4,5].map(i => <Sparkles key={i} className="w-4 h-4 fill-primary" />)}
                 </div>
                 <p className="text-gray-300 mb-6 leading-relaxed">
                   &ldquo;I used to spend 2 hours every Friday writing status updates. FlowDesk generates them in seconds and they&apos;re actually better than what I wrote myself.&rdquo;
                 </p>
               </div>
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500"></div>
                 <div>
                   <p className="font-bold text-sm">Alex Chen</p>
                   <p className="text-xs text-gray-500">Senior Engineer, Vercel</p>
                 </div>
               </div>
             </div>
             
             <div className="p-8 rounded-2xl border border-white/5 bg-card-bg flex flex-col justify-between">
               <div>
                 <div className="flex gap-1 text-primary mb-6">
                   {[1,2,3,4,5].map(i => <Sparkles key={i} className="w-4 h-4 fill-primary" />)}
                 </div>
                 <p className="text-gray-300 mb-6 leading-relaxed">
                   &ldquo;The promotion packet feature alone is worth it. It pulled together 6 months of my work, linked everything to the leveling rubric. My manager was impressed.&rdquo;
                 </p>
               </div>
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-600"></div>
                 <div>
                   <p className="font-bold text-sm">Priya Patel</p>
                   <p className="text-xs text-gray-500">Staff Engineer, GitHub</p>
                 </div>
               </div>
             </div>
             
             <div className="p-8 rounded-2xl border border-white/5 bg-card-bg flex flex-col justify-between">
               <div>
                 <div className="flex gap-1 text-primary mb-6">
                   {[1,2,3,4,5].map(i => <Sparkles key={i} className="w-4 h-4 fill-primary" />)}
                 </div>
                 <p className="text-gray-300 mb-6 leading-relaxed">
                   &ldquo;As an engineering manager of 15 engineers, FlowDesk saves me hours of chasing people for updates. Action items from every meeting just appear in Jira automatically.&rdquo;
                 </p>
               </div>
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500"></div>
                 <div>
                   <p className="font-bold text-sm">Mihail Volkov</p>
                   <p className="text-xs text-gray-500">Engineering Manager, Stripe</p>
                 </div>
               </div>
             </div>
           </div>
         </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 border-t border-white/5">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="text-center mb-16">
            <p className="text-primary text-sm font-bold tracking-widest uppercase mb-4">FAQ</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Common questions</h2>
            <p className="text-gray-400">Everything you need to know about the product and privacy.</p>
          </div>
          
          <div className="space-y-4">
            <details className="group border border-white/10 bg-card-bg rounded-2xl [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 cursor-pointer select-none font-semibold text-lg hover:text-primary transition-colors">
                Is my company data secure and private?
                <ChevronRight className="w-5 h-5 text-gray-500 group-open:rotate-90 transition-transform" />
              </summary>
              <div className="px-6 pb-6 text-gray-400 text-sm leading-relaxed">
                Yes. We use enterprise-grade end-to-end encryption. Your data is strictly used for your workspace, and we <strong>never</strong> use your code, transcripts, or Jira tickets to train our AI models. We are fully SOC2 compliant.
              </div>
            </details>
            
            <details className="group border border-white/10 bg-card-bg rounded-2xl [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 cursor-pointer select-none font-semibold text-lg hover:text-primary transition-colors">
                Does the bot announce itself when joining meetings?
                <ChevronRight className="w-5 h-5 text-gray-500 group-open:rotate-90 transition-transform" />
              </summary>
              <div className="px-6 pb-6 text-gray-400 text-sm leading-relaxed">
                Yes. For compliance reasons, the FlowDesk agent always announces its presence in the meeting chat and requests necessary recording permissions depending on your platform and local regulations.
              </div>
            </details>

            <details className="group border border-white/10 bg-card-bg rounded-2xl [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 cursor-pointer select-none font-semibold text-lg hover:text-primary transition-colors">
                What if the AI misses important context?
                <ChevronRight className="w-5 h-5 text-gray-500 group-open:rotate-90 transition-transform" />
              </summary>
              <div className="px-6 pb-6 text-gray-400 text-sm leading-relaxed">
                Our models are specifically fine-tuned for engineering terminology. However, you always remain in control &mdash; every standup, Jira ticket, and impact report can be reviewed and edited before it gets synced or published.
              </div>
            </details>

            <details className="group border border-white/10 bg-card-bg rounded-2xl [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 cursor-pointer select-none font-semibold text-lg hover:text-primary transition-colors">
                Do I have to connect all my integrations?
                <ChevronRight className="w-5 h-5 text-gray-500 group-open:rotate-90 transition-transform" />
              </summary>
              <div className="px-6 pb-6 text-gray-400 text-sm leading-relaxed">
                No, FlowDesk works standalone as a meeting bot and text generator. But to get the most out of the Weekly Impact Reporter and automated Jira tracking, we highly recommend securely linking your GitHub and issue tracking tools.
              </div>
            </details>

            <details className="group border border-white/10 bg-card-bg rounded-2xl [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between p-6 cursor-pointer select-none font-semibold text-lg hover:text-primary transition-colors">
                Can I use it for personal projects for free?
                <ChevronRight className="w-5 h-5 text-gray-500 group-open:rotate-90 transition-transform" />
              </summary>
              <div className="px-6 pb-6 text-gray-400 text-sm leading-relaxed">
                Absolutely! Our Starter plan is forever free for individuals. It includes 4 meetings per month, the standup generator, and basic summaries to help you stay organized without spending a dime.
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 border-t border-white/5 bg-black/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-primary text-sm font-bold tracking-widest uppercase mb-4">Pricing</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Start free. Scale<br />as you grow.</h2>
            <p className="text-gray-400">No credit card required. Cancel anytime.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Starter */}
            <div className="p-8 rounded-2xl border border-white/10 bg-card-bg">
              <p className="text-sm font-semibold text-gray-400 mb-2 uppercase tracking-wider">Starter</p>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-5xl font-bold">₹0</span>
              </div>
              <p className="text-sm text-gray-400 mb-8">Forever free for individuals</p>
              
              <ul className="space-y-4 mb-8 text-sm text-gray-300">
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> 4 meetings / month</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Standup generator</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Basic summaries</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Slack follow-ups</li>
              </ul>
              <Link href="/dashboard" className="block text-center w-full py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/5 transition-colors">Get started free</Link>
            </div>
            
            {/* Pro */}
            <div className="p-8 rounded-2xl border border-primary bg-primary/5 relative transform md:-translate-y-4 shadow-2xl shadow-primary/10">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Popular</div>
              <p className="text-sm font-semibold text-primary mb-2 uppercase tracking-wider">Pro</p>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-5xl font-bold">₹1,499</span>
                <span className="text-gray-400 text-sm">/ per user / month</span>
              </div>
              <p className="text-sm text-gray-400 mb-8">For professional engineers</p>
              
              <ul className="space-y-4 mb-8 text-sm text-gray-300">
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Higher daily AI quotas</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Jira & Confluence sync</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Weekly impact reports</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Promotion packet</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Slack & Teams bot setup</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Priority support</li>
              </ul>
              <Link href="/dashboard" className="block text-center w-full py-3 rounded-xl bg-primary text-black font-semibold hover:bg-primary-hover transition-colors">Start Pro trial &rarr;</Link>
            </div>
            
            {/* Enterprise */}
            <div className="p-8 rounded-2xl border border-white/10 bg-card-bg">
              <p className="text-sm font-semibold text-gray-400 mb-2 uppercase tracking-wider">Enterprise</p>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-5xl font-bold">Custom</span>
              </div>
              <p className="text-sm text-gray-400 mb-8">For teams and organizations</p>
              
              <ul className="space-y-4 mb-8 text-sm text-gray-300">
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> SSO / SAML</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Custom integrations</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> SLA guarantee</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Dedicated support</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> On-prem option</li>
                <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-primary" /> Audit logs</li>
              </ul>
              <Link href="/dashboard" className="block text-center w-full py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/5 transition-colors">Contact sales</Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-32 border-t border-white/5 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-30" />
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6">
            Stop documenting.<br />
            <span className="text-gradient">Start shipping.</span>
          </h2>
          <p className="text-gray-400 mb-10">Join 10,000+ engineers who reclaimed their calendar.</p>
          <Link href="/dashboard" className="w-fit bg-primary hover:bg-primary-hover text-black px-8 py-4 rounded-full font-bold text-lg transition-colors flex items-center gap-2 mx-auto">
            Get started for free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
