import { prisma } from "@/lib/prisma";
import { FileText, Calendar, Sparkles, ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { GenerateReportButton } from "./GenerateReportButton";
import { ConfluencePublishButton } from "./ConfluencePublishButton";
import { ReportRecordMenu } from "@/components/ReportRecordMenu";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { workspace } = await getActiveWorkspace(user.id);
  const reports = await prisma.report.findMany({
    where: { workspaceId: workspace.id, type: "WEEKLY_IMPACT" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <FileText className="text-primary w-6 h-6" />
          Impact Reports
        </h1>
        <p className="text-gray-400 text-sm">
          FlowDesk pulls your completed tickets, PRs, and action items to automatically draft your weekly updates.
        </p>
      </div>

      {/* Generate Panel */}
      <GenerateReportButton />

      {/* Previous Reports */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-400" />
          Previous Reports
        </h3>
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="border border-white/5 bg-card-bg rounded-2xl p-12 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">No reports generated yet</h3>
              <p className="text-gray-400 text-sm max-w-sm">
                Generate your first weekly impact report to see how FlowDesk summarizes your week&apos;s work automatically.
              </p>
            </div>
          ) : (
            reports.map((report) => (
              <details key={report.id} className="group border border-white/5 bg-card-bg rounded-xl [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                  <div className="flex items-center gap-3">
                    <ReportRecordMenu reportId={report.id} currentTitle={report.title || "Weekly Impact Summary"} />
                    <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">{report.title || "Weekly Impact Summary"}</h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {report.periodStart?.toLocaleDateString()} - {report.periodEnd?.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-white/5 border border-white/10 text-gray-300">
                      AI Generated
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                  </div>
                </summary>
                <div className="p-6 border-t border-white/5 bg-black/40 rounded-b-xl">
                  <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-a:text-primary prose-strong:text-white marker:text-gray-600 prose-ul:pl-4">
                    <ReactMarkdown>{report.content}</ReactMarkdown>
                  </div>
                  <ConfluencePublishButton
                    reportId={report.id}
                    existingUrl={report.confluenceUrl}
                  />
                </div>
              </details>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
