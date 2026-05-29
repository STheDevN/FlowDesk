import Link from "next/link";
import { Mountain } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-white/5">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <Mountain className="h-6 w-6 text-primary group-hover:scale-110 transition-transform" />
          <span className="font-bold text-xl tracking-tight">FlowDesk</span>
        </Link>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
          <Link href="/#features" className="hover:text-white transition-colors">Features</Link>
          <Link href="/#faq" className="hover:text-white transition-colors">FAQ</Link>
          <Link href="/#pricing" className="hover:text-white transition-colors">Pricing</Link>
          <Link href="/#reviews" className="hover:text-white transition-colors">Reviews</Link>
        </nav>
        
        <div className="flex items-center gap-4">
          {user ? (
            <Link 
              href="/dashboard" 
              className="bg-primary hover:bg-primary-hover text-black px-4 py-2 rounded-full text-sm font-semibold transition-colors"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-gray-400 hover:text-white text-sm font-medium transition-colors">
                Sign in
              </Link>
              <Link 
                href="/signup" 
                className="bg-primary hover:bg-primary-hover text-black px-4 py-2 rounded-full text-sm font-semibold transition-colors"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

