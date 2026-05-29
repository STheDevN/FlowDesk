import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ChevronDown, Sparkles, MessageSquare, FileText, Calendar } from "lucide-react";
import { MeetingTrackerDetail } from "./MeetingTrackerDetail";
import { MeetingRecordMenu } from "@/components/MeetingRecordMenu";
import { ReportRecordMenu } from "@/components/ReportRecordMenu";

export const dynamic = "force-dynamic";

// Server Component fetching data directly from Prisma
export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const userName = user.name || user.email.split("@")[0];

  const totalMeetings = await prisma.meeting.count({
    where: {
      attendees: {
        some: {
          id: user.id
        }
      }
    }
  });

  const totalActionItems = await prisma.actionItem.count({
    where: {
      ownerId: user.id
    }
  });

  const hoursSaved = (totalMeetings * 0.6).toFixed(1);
  
  const recentActionItems = await prisma.actionItem.findMany({
    where: {
      ownerId: user.id
    },
    orderBy: { createdAt: 'desc' },
    take: 3,
    include: { meeting: { select: { title: true } } }
  });

  const openTickets = await prisma.ticket.findMany({
    where: {
      status: { not: "DONE" },
      meeting: {
        attendees: {
          some: {
            id: user.id
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 3,
  });

  const meetingsList = await prisma.meeting.findMany({
    where: {
      attendees: {
        some: {
          id: user.id
        }
      }
    },
    orderBy: { date: 'desc' },
    take: 5,
  });

  const standupReports = await prisma.report.findMany({
    where: {
      userId: user.id,
      type: "STANDUP",
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const impactReports = await prisma.report.findMany({
    where: {
      userId: user.id,
      type: "WEEKLY_IMPACT",
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Welcome back, {userName}</h1>
        <p className="text-gray-400 text-sm">Here is what FlowDesk has automated for you recently.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Meetings tracked</div>
          <div className="text-3xl font-semibold text-primary">{totalMeetings}</div>
        </div>
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Action items captured</div>
          <div className="text-3xl font-semibold text-primary">{totalActionItems}</div>
        </div>
        <div className="p-4 rounded-xl border border-white/5 bg-card-bg">
          <div className="text-xs text-gray-500 mb-1">Hours saved</div>
          <div className="text-3xl font-semibold text-primary">{hoursSaved}h</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Action Items */}
        <div className="rounded-xl border border-white/5 bg-card-bg p-5">
          <h3 className="text-sm font-medium mb-4 flex items-center justify-between">
            Recent Action Items
          </h3>
          <div className="space-y-4">
            {recentActionItems.length === 0 ? (
              <p className="text-sm text-gray-500">No action items yet.</p>
            ) : (
              recentActionItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    item.status === 'DONE' ? 'bg-green-500' : 
                    item.status === 'IN_PROGRESS' ? 'bg-blue-500' : 'bg-yellow-500'
                  }`}></div>
                  <div>
                    <p className="text-sm text-gray-300 font-medium">{item.description}</p>
                    <p className="text-xs text-gray-500 mt-0.5">From: {item.meeting.title}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Tickets */}
        <div className="rounded-xl border border-white/5 bg-card-bg p-5">
          <h3 className="text-sm font-medium mb-4 flex items-center justify-between">
            Open Tickets Generated
          </h3>
          <div className="space-y-3">
            {openTickets.length === 0 ? (
              <p className="text-sm text-gray-500">No open tickets.</p>
            ) : (
              openTickets.map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-gray-500">{ticket.issueKey}</span>
                    <span className="text-sm text-gray-300">{ticket.title}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded ${
                    ticket.status === 'IN_PROGRESS' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {ticket.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Meetings Action Trackers History */}
      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Meeting Action Trackers
        </h3>
        <div className="space-y-4">
          {meetingsList.length === 0 ? (
            <p className="text-sm text-gray-500">No meeting trackers generated yet. Use the simulator to create one.</p>
          ) : (
            meetingsList.map((meeting) => (
              <details key={meeting.id} className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                  <div className="flex items-center gap-3">
                    <MeetingRecordMenu meetingId={meeting.id} currentTitle={meeting.title} />
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {meeting.platform[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white group-hover:text-primary transition-colors">{meeting.title}</h4>
                      <p className="text-xs text-gray-500">
                        {new Date(meeting.date).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded font-medium">Completed</span>
                    <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                  </div>
                </summary>
                <div className="p-5 border-t border-white/5 bg-black/40 rounded-b-xl text-sm text-gray-300">
                  {(() => {
                    try {
                      if (meeting.summary && (meeting.summary.startsWith("{") || meeting.summary.startsWith("["))) {
                        const parsed = JSON.parse(meeting.summary);
                        return <MeetingTrackerDetail data={parsed} date={meeting.date} />;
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

      {/* Standup Outputs */}
      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-purple-400" />
          Recent Standup Outputs
        </h3>
        <div className="space-y-4">
          {standupReports.length === 0 ? (
            <p className="text-sm text-gray-500">No standup outputs yet. Use the Standup Generator to create one.</p>
          ) : (
            standupReports.map((report) => {
              let parsedData: { input: string; formats: Record<string, string> } | null = null;
              try {
                parsedData = JSON.parse(report.content);
              } catch (e) {
                console.error("Failed to parse standup data:", e);
              }

              return (
                <details key={report.id} className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                    <div className="flex items-center gap-3">
                      <ReportRecordMenu reportId={report.id} currentTitle={report.title || `Standup — ${new Date(report.createdAt).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric' })}`} />
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center">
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
                      <div className="grid md:grid-cols-2 gap-3">
                        {Object.entries(parsedData.formats).map(([key, value]) => (
                          <div key={key} className="border border-white/5 rounded-lg p-3">
                            <h5 className="text-xs font-semibold text-purple-400 mb-1.5 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</h5>
                            <p className="text-xs text-gray-400 whitespace-pre-wrap line-clamp-4">{value}</p>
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

      {/* Impact Reports */}
      <div className="mt-8 rounded-xl border border-white/5 bg-card-bg p-5">
        <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-400" />
          Recent Impact Reports
        </h3>
        <div className="space-y-4">
          {impactReports.length === 0 ? (
            <p className="text-sm text-gray-500">No impact reports yet. Use the Reports page to generate one.</p>
          ) : (
            impactReports.map((report) => (
              <details key={report.id} className="group border border-white/5 bg-black/20 rounded-xl [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors select-none">
                  <div className="flex items-center gap-3">
                    <ReportRecordMenu reportId={report.id} currentTitle={report.title || "Weekly Impact Report"} />
                    <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">
                        {report.title || "Weekly Impact Report"}
                      </h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {report.periodStart?.toLocaleDateString()} - {report.periodEnd?.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded font-medium">AI Generated</span>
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
