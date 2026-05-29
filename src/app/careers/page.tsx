import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Briefcase, MapPin, Users, Send } from "lucide-react";
import Link from "next/link";

export default function CareersPage() {
  const jobs = [
    {
      title: "Senior AI Engineer (NLP/RAG)",
      department: "Engineering",
      location: "San Francisco, CA / Remote",
      description: "Build semantic parsing engines and vector pipeline integrations for corporate database layers."
    },
    {
      title: "Senior Full-Stack Product Engineer",
      department: "Engineering",
      location: "Remote",
      description: "Own Next.js dashboard architectures, real-time sync systems, and premium responsive panels."
    },
    {
      title: "Developer Relations Manager",
      department: "Product",
      location: "Remote",
      description: "Drive adoption across open source pipelines, lead webinars, and write technical guides."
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
            Help us delete developer <br />
            <span className="text-gradient">administrative overhead.</span>
          </h1>
          <p className="text-lg text-gray-400 max-w-xl mx-auto mb-8">
            We are looking for builders, hackers, and deep technical thinkers to create the next generation of automation tools.
          </p>
        </div>
      </section>

      {/* JobList Grid */}
      <section className="py-12 pb-24 border-t border-white/5 bg-black/25">
        <div className="container mx-auto px-6 max-w-4xl">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">Active Openings</h2>
          <div className="space-y-4">
            {jobs.map((job, idx) => (
              <div key={idx} className="bg-card-bg border border-white/5 p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:border-white/10 transition-colors">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {job.department}
                  </span>
                  <h3 className="text-lg font-bold text-white">{job.title}</h3>
                  <p className="text-gray-400 text-xs flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </p>
                  <p className="text-gray-400 text-xs max-w-md pt-2">
                    {job.description}
                  </p>
                </div>
                <button className="bg-white/5 border border-white/10 hover:bg-primary hover:text-black hover:border-primary text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all w-full md:w-auto justify-center">
                  Apply Now <Send className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
