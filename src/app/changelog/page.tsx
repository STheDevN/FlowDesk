import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CheckCircle2 } from "lucide-react";

export default function ChangelogPage() {
  const releases = [
    {
      version: "v1.1.0",
      date: "May 2026",
      title: "Audience Filtering & Custom Models",
      description: "You can now customize model constraints and select tailored writing formats for the Standup Generator.",
      improvements: [
        "Added QA Handoff format to Standup options",
        "Optimized client-side route loads via Suspense structures",
        "Database fallback creation on server actions to avoid seeded dependencies"
      ],
      type: "feature"
    },
    {
      version: "v1.0.0",
      date: "April 2026",
      title: "FlowDesk Launch",
      description: "The initial launch of the unified AI-agent panel designed specifically for corporate software teams.",
      improvements: [
        "Interactive meeting transcriber & summary compiler",
        "Weekly Impact Reporter integrating Git/Jira history",
        "Fully functional local sqlite database mapping with Prisma client"
      ],
      type: "major"
    }
  ];

  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            Changelog
          </h1>
          <p className="text-lg text-gray-400 max-w-xl mx-auto mb-8">
            Keep up to date with new features, integrations, and optimizations we ship weekly to FlowDesk.
          </p>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-12 pb-24">
        <div className="container mx-auto px-6 max-w-3xl">
          <div className="relative border-l border-white/10 pl-6 ml-4 space-y-16">
            {releases.map((release, idx) => (
              <div key={idx} className="relative">
                {/* Timeline Dot */}
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border border-primary bg-background flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                </div>

                <div className="bg-card-bg border border-white/5 p-6 rounded-2xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold font-mono text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                        {release.version}
                      </span>
                      <h3 className="text-xl font-bold text-white">{release.title}</h3>
                    </div>
                    <span className="text-xs text-gray-500 font-medium">{release.date}</span>
                  </div>

                  <p className="text-gray-400 text-sm leading-relaxed mb-6">
                    {release.description}
                  </p>

                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">What&apos;s Shipped</h4>
                  <ul className="space-y-2">
                    {release.improvements.map((improvement, i) => (
                      <li key={i} className="text-xs text-gray-300 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{improvement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
