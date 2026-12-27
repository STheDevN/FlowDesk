import { redirect } from "next/navigation";
import { Sparkles, ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { prisma } from "@/lib/prisma";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { getQuotaSnapshot } from "@/lib/rate-limit";
import { SimulateForm } from "./SimulateForm";
import { MeetingTrackerDetail } from "../MeetingTrackerDetail";
import { MeetingRecordMenu } from "@/components/MeetingRecordMenu";

export const dynamic = "force-dynamic";

export default async function SimulateMeetingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { workspace } = await getActiveWorkspace(user.id);
  const [quota, meetings] = await Promise.all([
    getQuotaSnapshot(user.id),
    prisma.meeting.findMany({
      where: { workspaceId: workspace.id },
      include: { tickets: true },
      orderBy: { date: "desc" },
    }),
  ]);

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <Sparkles className="text-primary w-6 h-6" />
          Meeting to Action Tracker
        </h1>
        <p className="text-gray-400 text-sm">
          Paste a meeting transcript or upload audio. FlowDesk extracts summaries, decisions, action
          items, and ticket drafts ready for approval.
        </p>
      </div>

      <SimulateForm remainingQuota={quota.remaining} dailyLimit={quota.limit} />

      <div className="mt-10">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Previous Meeting Trackers
        </h3>
        <div className="space-y-4">
          {meetings.length === 0 ? (
            <p className="text-sm text-gray-500 bg-card-bg border border-white/5 rounded-xl p-6 text-center">
              No meeting trackers generated yet. Paste a transcript or upload audio above.
            </p>
          ) : (
            meetings.map((meeting) => (
              <details
                key={meeting.id}
                className="group border border-white/5 bg-card-bg rounded-xl [&_summary::-webkit-details-marker]:hidden"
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
                    <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded font-medium">
                      {meeting.source}
                    </span>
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
    </div>
  );
}
