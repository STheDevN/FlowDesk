import {
  Terminal,
  FileText,
  Sparkles,
  MessageSquare,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { getActiveWorkspace, getCurrentUser, logoutAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { workspace } = await getActiveWorkspace(user.id);
  const pendingApprovals = await prisma.approvalItem.count({
    where: { workspaceId: workspace.id, status: "PENDING_REVIEW" },
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-card-bg">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-bold text-lg tracking-tight text-white hover:text-primary transition-colors">
            FlowDesk
          </Link>
          <div className="h-4 w-px bg-white/10 mx-2"></div>
          <div className="text-sm text-gray-400">Workspace Summary</div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-gray-300 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
            <UserIcon className="w-4 h-4 text-primary" />
            <span className="font-medium">{user.name || user.email}</span>
          </div>
          
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-red-400 bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </form>
        </div>
      </header>

      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="w-64 border-r border-white/5 py-8 pr-6 hidden md:block">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-3">Menu</div>
            <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 text-sm transition-colors">
              <Terminal className="w-4 h-4" /> Summary
            </Link>
            <Link href="/dashboard/simulate" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-primary hover:bg-white/5 text-sm transition-colors">
              <Sparkles className="w-4 h-4" /> Meeting to Action
            </Link>
            <Link href="/dashboard/standup" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-purple-400 hover:bg-white/5 text-sm transition-colors">
              <MessageSquare className="w-4 h-4" /> Standup Generator
            </Link>
            <Link href="/dashboard/reports" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 text-sm transition-colors">
              <FileText className="w-4 h-4" /> Reports
            </Link>
            <Link href="/dashboard/approvals" className="flex items-center justify-between px-3 py-2 rounded-lg text-gray-400 hover:text-amber-300 hover:bg-white/5 text-sm transition-colors">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Approvals
              </span>
              {pendingApprovals > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {pendingApprovals}
                </span>
              )}
            </Link>
            <Link href="/dashboard/workflows" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-emerald-300 hover:bg-white/5 text-sm transition-colors">
              <Workflow className="w-4 h-4" /> Workflows
            </Link>
            <Link href="/dashboard/integrations" className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-white/5 text-sm transition-colors mt-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><rect width="8" height="8" x="2" y="2" rx="2"/><rect width="8" height="8" x="14" y="2" rx="2"/><rect width="8" height="8" x="2" y="14" rx="2"/><rect width="8" height="8" x="14" y="14" rx="2"/></svg> Integrations
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 py-8 md:pl-8 px-6">
          <Suspense fallback={
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          }>
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

