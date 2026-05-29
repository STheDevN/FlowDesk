import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BookOpen, Calendar, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function BlogPage() {
  const posts = [
    {
      title: "How We Automated Sprint Notes and Saved 8 Hours a Week",
      excerpt: "Read about our internal engineering journey to eliminate administrative drag using context-aware LLM decoders.",
      date: "May 20, 2026",
      readTime: "5 min read",
      category: "Productivity",
      author: "Alex Chen"
    },
    {
      title: "The Danger of LLMs Training on Private Repository Code",
      excerpt: "A deep dive into security architectures, vector privacy, and why corporate teams need strictly siloed data layers.",
      date: "May 12, 2026",
      readTime: "8 min read",
      category: "Security",
      author: "Sarah Jenkins"
    },
    {
      title: "Designing Developer Panels for Speed: HSL and Minimal CSS",
      excerpt: "Why keyboard shortcuts and minimal styling outperform heavy custom components in day-to-day developer apps.",
      date: "April 28, 2026",
      readTime: "4 min read",
      category: "Design",
      author: "Mihail Volkov"
    }
  ];

  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-4xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            FlowDesk Blog
          </h1>
          <p className="text-lg text-gray-400 max-w-xl mx-auto mb-8">
            Insights on engineering velocity, team productivity, developer relations, and artificial intelligence.
          </p>
        </div>
      </section>

      {/* Blog Grid */}
      <section className="py-12 pb-24">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="grid md:grid-cols-3 gap-8">
            {posts.map((post, idx) => (
              <article key={idx} className="bg-card-bg border border-white/5 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-white/10 transition-colors group">
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded">
                      {post.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2 group-hover:text-primary transition-colors leading-tight">
                    {post.title}
                  </h3>
                  <p className="text-gray-400 text-xs leading-relaxed mb-6">
                    {post.excerpt}
                  </p>
                </div>
                <div className="p-6 pt-0 border-t border-white/5 flex items-center justify-between mt-auto">
                  <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {post.date}
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> {post.readTime}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
