import { prisma } from "@/lib/prisma";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MessageSquare, ChevronDown } from "lucide-react";
import { StandupForm } from "./StandupForm";
import { ReportRecordMenu } from "@/components/ReportRecordMenu";
import { GeneratedFormats } from "@/app/actions/standup";
import { SlackExportButton } from "./SlackExportButton";
import { JiraCommentButton } from "./JiraCommentButton";

export const dynamic = "force-dynamic";

const formatLabels: Record<keyof GeneratedFormats, { label: string; color: string }> = {
  slackStandup: { label: "Slack Standup", color: "text-green-400" },
  managerUpdate: { label: "Manager Update", color: "text-blue-400" },
  clientMessage: { label: "Client-Safe Message", color: "text-purple-400" },
  jiraComment: { label: "Jira Comment", color: "text-blue-400" },
  delayMessage: { label: "Delay Message", color: "text-orange-400" },
  escalation: { label: "Escalation", color: "text-red-400" },
  qaHandoff: { label: "QA Handoff", color: "text-teal-400" },
};

export default async function StandupGeneratorPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { workspace } = await getActiveWorkspace(user.id);
  const standupReports = await prisma.report.findMany({
    where: {
      workspaceId: workspace.id,
      type: "STANDUP",
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl">
      <div className="mb-8">
        <p className="text-purple-400 text-xs font-bold tracking-widest uppercase mb-2">Feature 03</p>
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          One Input. Seven Outputs.
        </h1>
        <p className="text-gray-400 text-sm max-w-2xl">
          Feed your rough notes and blockers once. FlowDesk generates a daily standup, manager update, client message, Jira comment, delay message, and escalation &mdash; each tuned for its audience.
        </p>
      </div>

      <StandupForm />

      {/* Previous Standup Outputs */}
      <div className="mt-10">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-purple-400" />
          Previous Standup Outputs
        </h3>
        <div className="space-y-4">
          {standupReports.length === 0 ? (
            <p className="text-sm text-gray-500 bg-card-bg border border-white/5 rounded-xl p-6 text-center">
              No standup outputs yet. Generate your first one above.
            </p>
          ) : (
            standupReports.map((report) => {
              let parsedData: { input: string; formats: GeneratedFormats } | null = null;
              try {
                parsedData = JSON.parse(report.content);
              } catch (e) {
                console.error("Failed to parse standup data:", e);
              }

              return (
                <details key={report.id} className="group border border-white/5 bg-card-bg rounded-xl [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                    <div className="flex items-center gap-3">
                      <ReportRecordMenu reportId={report.id} currentTitle={report.title || `Standup — ${new Date(report.createdAt).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric' })}`} />
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-xs">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white group-hover:text-purple-400 transition-colors">
                          {report.title || <>Standup &mdash; {new Date(report.createdAt).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric' })}</>}
                        </h4>
                        <p className="text-xs text-gray-500 truncate max-w-md">
                          {parsedData?.input ? parsedData.input.substring(0, 80) + (parsedData.input.length > 80 ? "..." : "") : "Standup output"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded font-medium">7 Formats</span>
                      <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                    </div>
                  </summary>
                  <div className="p-5 border-t border-white/5 bg-black/40 rounded-b-xl text-sm text-gray-300">
                    {parsedData?.formats ? (
                      <div className="space-y-4">
                        {(Object.keys(formatLabels) as Array<keyof GeneratedFormats>).map((key) => (
                          <div key={key} className="border border-white/5 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h5 className={`text-xs font-semibold ${formatLabels[key].color}`}>
                                {formatLabels[key].label}
                              </h5>
                              {key === "slackStandup" && (
                                <SlackExportButton reportId={report.id} formatKey={key} content={parsedData!.formats[key]} />
                              )}
                              {key === "jiraComment" && (
                                <JiraCommentButton content={parsedData!.formats[key]} />
                              )}
                            </div>
                            <p className="text-sm text-gray-300 whitespace-pre-wrap">{parsedData!.formats[key]}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">Could not parse standup data.</p>
                    )}
                  </div>
                </details>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
