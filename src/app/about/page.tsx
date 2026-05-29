import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Terminal, Rocket, Shield } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="min-h-screen pt-16 bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-gradient-to-b from-primary/10 to-transparent blur-3xl -z-10 opacity-60 pointer-events-none" />
        
        <div className="container mx-auto px-6 max-w-3xl text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">
            We build for engineers who <br />
            <span className="text-gradient">just want to ship.</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-8">
            FlowDesk was founded by software developers who grew tired of spending hours writing status updates, summarizing meetings, and filing tickets. Our mission is to automate administrative overhead entirely.
          </p>
        </div>
      </section>

      {/* Mission / Values */}
      <section className="py-20 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Our Core Values</h2>
            <p className="text-gray-400 text-sm max-w-md mx-auto">
              How we approach building tools for the world&apos;s most demanding engineering teams.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-card-bg border border-white/5 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <Rocket className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Focus on Flow State</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Context-switching kills productivity. Our integrations sit silently in the background, keeping you focused on writing code.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Privacy by Default</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                We believe your transcripts and repositories are strictly yours. We enforce strict data encryption and zero LLM-training policies.
              </p>
            </div>

            <div className="bg-card-bg border border-white/5 p-6 rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                <Terminal className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold mb-2">Developer First</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                We build APIs, markdown exports, and keyboard-driven panel interfaces designed to fit natively into standard developer workflows.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
