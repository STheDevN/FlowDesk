import Link from "next/link";
import { Mountain, Mic, FileText, CheckSquare, Sparkles, GitBranch, Users, Layout, Book, Hash, Info, BookOpen, Briefcase, MapPin, Phone, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-black/50 py-16">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-16">
          <div className="col-span-2 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <Mountain className="h-6 w-6 text-primary" />
              <span className="font-bold text-xl tracking-tight">FlowDesk</span>
            </div>
            <p className="text-gray-400 text-sm max-w-xs leading-relaxed">
              AI-powered workspace tools for IT teams and corporate engineers. Built to eliminate administrative overhead.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">Product</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li><Link href="/product/meeting-agent" className="flex items-center gap-2 hover:text-primary transition-colors"><Mic className="w-4 h-4 shrink-0"/> Meeting Agent</Link></li>
              <li><Link href="/product/impact-reporter" className="flex items-center gap-2 hover:text-primary transition-colors"><FileText className="w-4 h-4 shrink-0"/> Impact Reporter</Link></li>
              <li><Link href="/product/standup-generator" className="flex items-center gap-2 hover:text-primary transition-colors"><CheckSquare className="w-4 h-4 shrink-0"/> Standup Generator</Link></li>
              <li><Link href="/changelog" className="flex items-center gap-2 hover:text-primary transition-colors"><Sparkles className="w-4 h-4 shrink-0"/> Changelog</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">Integrations</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li><Link href="/dashboard/integrations" className="flex items-center gap-2 hover:text-primary transition-colors"><GitBranch className="w-4 h-4 shrink-0"/> GitHub</Link></li>
              <li><Link href="/dashboard/integrations" className="flex items-center gap-2 hover:text-primary transition-colors"><Users className="w-4 h-4 shrink-0"/> Microsoft Teams</Link></li>
              <li><Link href="/dashboard/integrations" className="flex items-center gap-2 hover:text-primary transition-colors"><Layout className="w-4 h-4 shrink-0"/> Jira</Link></li>
              <li><Link href="/dashboard/integrations" className="flex items-center gap-2 hover:text-primary transition-colors"><Book className="w-4 h-4 shrink-0"/> Confluence</Link></li>
              <li><Link href="/dashboard/integrations" className="flex items-center gap-2 hover:text-primary transition-colors"><Hash className="w-4 h-4 shrink-0"/> Slack</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4 text-white">Company</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li><Link href="/about" className="flex items-center gap-2 hover:text-primary transition-colors"><Info className="w-4 h-4 shrink-0"/> About</Link></li>
              <li><Link href="/blog" className="flex items-center gap-2 hover:text-primary transition-colors"><BookOpen className="w-4 h-4 shrink-0"/> Blog</Link></li>
              <li><Link href="/careers" className="flex items-center gap-2 hover:text-primary transition-colors"><Briefcase className="w-4 h-4 shrink-0"/> Careers</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 text-white">Contact Us</h4>
            <div className="space-y-4 text-sm text-gray-400">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">27 Tower  1 World Trade Centre, Kharadi<br/>Pune, Maharashtra, India 413501</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 shrink-0" />
                <p>+123-456-789</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 shrink-0" />
                <a href="mailto:contact@flowdesk.com" className="hover:text-primary transition-colors">contact@flowdesk.com</a>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row items-center justify-between pt-8 border-t border-white/5 text-xs text-gray-500">
          <p>© 2026 FlowDesk Inc. All rights reserved.</p>
          <p className="flex items-center gap-1 mt-4 md:mt-0">
            Made with <span className="text-red-500">♥</span> for engineers who just want to ship.
          </p>
        </div>
      </div>
    </footer>
  );
}
