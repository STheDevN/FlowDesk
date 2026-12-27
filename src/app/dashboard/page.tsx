import { redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ChevronDown, Sparkles, MessageSquare, FileText, Calendar, GitBranch, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { getQuotaSnapshot } from "@/lib/rate-limit";
import { MeetingTrackerDetail } from "./MeetingTrackerDetail";
import { MeetingRecordMenu } from "@/components/MeetingRecordMenu";
import { ReportRecordMenu } from "@/components/ReportRecordMenu";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { workspace } = await getActiveWorkspace(user.id);
  const userName = user.name || user.email.split("@")[0];

  const [
    quota,
    totalMeetings,
    totalActionItems,
    pendingApprovals,
    openTicketsCount,
    recentActionItems,
    openTickets,
    meetingsList,
    standupReports,
    impactReports,
    githubActivities,
  ] = await Promise.all([
    getQuotaSnapshot(user.id),
    prisma.meeting.count({ where: { workspaceId: workspace.id } }),
    prisma.actionItem.count({ where: { workspaceId: workspace.id } }),
    prisma.approvalItem.count({
      where: { workspaceId: workspace.id, status: "PENDING_REVIEW" },
    }),
    prisma.ticket.count({
      where: { workspaceId: workspace.id, status: { not: "DONE" } },
    }),
    prisma.actionItem.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { meeting: { select: { title: true } } },
    }),
    prisma.ticket.findMany({
      where: { workspaceId: workspace.id, status: { not: "DONE" } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    prisma.meeting.findMany({
      where: { workspaceId: workspace.id },
      include: { tickets: true },
      orderBy: { date: "desc" },
      take: 5,
    }),
    prisma.report.findMany({
      where: { workspaceId: workspace.id, type: "STANDUP" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.report.findMany({
      where: { workspaceId: workspace.id, type: "WEEKLY_IMPACT" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.externalActivity.findMany({
      where: { workspaceId: workspace.id, provider: "GITHUB" },
      orderBy: { occurredAt: "desc" },
      take: 8,
    }),
  ]);

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold mb-1">Welcome back, {userName}</h1>
          <p className="text-gray-400 text-sm">
            Workspace: <span className="text-gray-200 font-medium">{workspace.name}</span>
          </p>
        </div>
        <div className="text-xs text-gray-400 bg-card-bg border border-white/10 px-3.5 py-2 rounded-full">
          AI Quota: <span className="text-primary font-semibold">{quota.remaining}</span> /{" "}
          {quota.limit} remaining today
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Meetings tracked</div>
          <div className="text-3xl font-semibold text-primary">{totalMeetings}</div>
        </div>
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Action items</div>
          <div className="text-3xl font-semibold text-primary">{totalActionItems}</div>
        </div>
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Open tickets</div>
          <div className="text-3xl font-semibold text-sky-400">{openTicketsCount}</div>
        </div>
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Pending approvals</div>
          <div className="text-3xl font-semibold text-amber-400">{pendingApprovals}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-white/5 bg-card-bg p-5">
          <h3 className="text-sm font-medium mb-4">Recent Action Items</h3>
          <div className="space-y-4">
            {recentActionItems.length === 0 ? (
              <p className="text-sm text-gray-500">No action items yet.</p>
            ) : (
              recentActionItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      item.status === "COMPLETED"
                        ? "bg-green-500"
                        : item.status === "IN_PROGRESS"
                        ? "bg-blue-500"
                        : "bg-yellow-500"
                    }`}
                  ></div>
                  <div>
                    <p className="text-sm text-gray-300 font-medium">{item.description}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.assigneeName ? `${item.assigneeName} · ` : ""}From: {item.meeting.title}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/5 bg-card-bg p-5">
          <h3 className="text-sm font-medium mb-4">Open Tickets Generated</h3>
          <div className="space-y-3">
            {openTickets.length === 0 ? (
              <p className="text-sm text-gray-500">No open tickets.</p>
            ) : (
              openTickets.map((ticket) => {
              const linkedCount = ticket.issueKey
                ? githubActivities.filter((g) => g.linkedTicketKey === ticket.issueKey).length
                : 0;
              return (
                <div
                  key={ticket.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-gray-500">{ticket.issueKey}</span>
                    <span className="text-sm text-gray-300 truncate">{ticket.title}</span>
                    {linkedCount > 0 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 shrink-0">
                        {linkedCount} GH link{linkedCount > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded shrink-0 ${
                      ticket.status === "IN_PROGRESS"
                        ? "bg-blue-500/20 text-blue-400"
                        : "bg-gray-500/20 text-gray-400"
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>
              );
            })
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-400" />
          Recent GitHub Activity
        </h3>
        {githubActivities.length === 0 ? (
          <p className="text-sm text-gray-500">
            No synced GitHub commits, PRs, or issues yet. Connect GitHub and select repositories in
            Integrations.
          </p>
        ) : (
          <div className="space-y-2.5">
            {githubActivities.map((act) => (
              <div
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-black/40 border border-white/5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                      act.type === "PR"
                        ? "bg-purple-500/20 text-purple-300"
                        : act.type === "ISSUE"
                        ? "bg-sky-500/20 text-sky-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {act.type}
                  </span>
                  <span className="text-gray-200 truncate">{act.title}</span>
                  {act.linkedTicketKey && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 shrink-0">
                      {act.linkedTicketKey}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-gray-500 shrink-0">
                  {act.repo && <span className="font-mono text-[11px]">{act.repo}</span>}
                  {act.status && <span className="capitalize">{act.status}</span>}
                  {act.url && (
                    <a
                      href={act.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Meeting Action Trackers
        </h3>
        <div className="space-y-4">
          {meetingsList.length === 0 ? (
            <p className="text-sm text-gray-500">
              No meeting trackers generated yet. Use Meeting to Action to create one.
            </p>
          ) : (
            meetingsList.map((meeting) => (
              <details
                key={meeting.id}
                className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                  <div className="flex items-center gap-3">
                    <MeetingRecordMenu meetingId={meeting.id} currentTitle={meeting.title} />
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {meeting.platform[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white group-hover:text-primary transition-colors">
                        {meeting.title}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {new Date(meeting.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded font-medium">
                      Completed
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                  </div>
                </summary>
                <div className="p-5 border-t border-white/5 bg-black/40 rounded-b-xl text-sm text-gray-300">
                  {(() => {
                    try {
                      if (
                        meeting.summary &&
                        (meeting.summary.startsWith("{") || meeting.summary.startsWith("["))
                      ) {
                        const parsed = JSON.parse(meeting.summary);
                        return (
                          <MeetingTrackerDetail
                            data={parsed}
                            date={meeting.date}
                            meetingId={meeting.id}
                            persistedTickets={meeting.tickets}
                          />
                        );
                      }
                    } catch (e) {
                      console.error("Failed to parse meeting summary JSON:", e);
                    }
                    return (
                      <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-a:text-primary prose-strong:text-white marker:text-gray-500 prose-ul:pl-4">
                        <ReactMarkdown>{meeting.summary || ""}</ReactMarkdown>
                      </div>
                    );
                  })()}
                </div>
              </details>
            ))
          )}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-purple-400" />
          Recent Standup Outputs
        </h3>
        <div className="space-y-4">
          {standupReports.length === 0 ? (
            <p className="text-sm text-gray-500">
              No standup outputs yet. Use the Standup Generator to create one.
            </p>
          ) : (
            standupReports.map((report) => {
              let parsedData: { input: string; formats: Record<string, string> } | null = null;
              try {
                parsedData = JSON.parse(report.content);
              } catch (e) {
                console.error("Failed to parse standup data:", e);
              }

              return (
                <details
                  key={report.id}
                  className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                    <div className="flex items-center gap-3">
                      <ReportRecordMenu
                        reportId={report.id}
                        currentTitle={
                          report.title ||
                          `Standup — ${new Date(report.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}`
                        }
                      />
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white group-hover:text-purple-400 transition-colors">
                          {report.title || (
                            <>
                              Standup &mdash;{" "}
                              {new Date(report.createdAt).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </>
                          )}
                        </h4>
                        <p className="text-xs text-gray-500 truncate max-w-md">
                          {parsedData?.input
                            ? parsedData.input.substring(0, 80) +
                              (parsedData.input.length > 80 ? "..." : "")
                            : "Standup output"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded font-medium">
                        7 Formats
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                    </div>
                  </summary>
                  <div className="p-5 border-t border-white/5 bg-black/40 rounded-b-xl text-sm text-gray-300">
                    {parsedData?.formats ? (
                      <div className="grid md:grid-cols-2 gap-3">
                        {Object.entries(parsedData.formats).map(([key, value]) => (
                          <div key={key} className="border border-white/5 rounded-lg p-3">
                            <h5 className="text-xs font-semibold text-purple-400 mb-1.5 capitalize">
                              {key.replace(/([A-Z])/g, " $1").trim()}
                            </h5>
                            <p className="text-xs text-gray-400 whitespace-pre-wrap line-clamp-4">
                              {value}
                            </p>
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

      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-400" />
          Recent Impact Reports
        </h3>
        <div className="space-y-4">
          {impactReports.length === 0 ? (
            <p className="text-sm text-gray-500">
              No impact reports yet. Use the Reports page to generate one.
            </p>
          ) : (
            impactReports.map((report) => (
              <details
                key={report.id}
                className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                  <div className="flex items-center gap-3">
                    <ReportRecordMenu
                      reportId={report.id}
                      currentTitle={report.title || "Weekly Impact Report"}
                    />
                    <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">
                        {report.title || "Weekly Impact Report"}
                      </h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {report.periodStart?.toLocaleDateString()} -{" "}
                        {report.periodEnd?.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded font-medium">
                      AI Generated
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                  </div>
                </summary>
                <div className="p-5 border-t border-white/5 bg-black/40 rounded-b-xl text-sm text-gray-300">
                  <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-a:text-primary prose-strong:text-white marker:text-gray-500 prose-ul:pl-4">
                    <ReactMarkdown>{report.content}</ReactMarkdown>
                  </div>
                </div>
              </details>
            ))
          )}
        </div>
      </div>
    </>
  );
}
