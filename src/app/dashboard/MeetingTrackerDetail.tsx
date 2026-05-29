"use client";

import { Calendar, Users, Briefcase } from "lucide-react";

interface ActionItem {
  task: string;
  assignee: string;
  deadline: string;
  dependencyOrNote: string;
}

interface KeyDecision {
  category: string;
  decision: string;
}

interface IssuesAndRisks {
  category: string;
  risk: string;
}

interface MeetingData {
  title: string;
  project: string;
  participants: string[];
  executiveSummary: string;
  actionItems: ActionItem[];
  keyDecisions: KeyDecision[];
  issuesAndRisks: IssuesAndRisks[];
  backlog: string[];
  nextMeeting: {
    title: string;
    focus: string;
  };
  tickets?: {
    title: string;
    description: string;
    priority: string;
  }[];
  filterNote: string;
}

import { useState, useTransition } from "react";
import { exportTicketToJira } from "@/app/actions/integrations";

export function MeetingTrackerDetail({ data, date }: { data: MeetingData; date: Date }) {
  const [exportingTo, setExportingTo] = useState<number | null>(null);
  const [exported, setExported] = useState<number[]>([]);

  const handleExport = async (idx: number) => {
    setExportingTo(idx);
    try {
      await exportTicketToJira("mock_ticket_id");
      setExported(prev => [...prev, idx]);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setExportingTo(null);
    }
  };
  const formattedDate = new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="bg-[#0b0f17] border border-white/5 rounded-2xl p-6 md:p-8 text-left space-y-8 font-sans max-w-5xl mx-auto shadow-2xl">
      {/* Title & Header */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-white mb-2">{data.title}</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-gray-500" />
            Date: {formattedDate}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5 text-gray-500" />
            Project: {data.project}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-gray-500" />
            Participants: {data.participants.join(", ")}
          </span>
        </div>
      </div>

      <hr className="border-white/5" />

      {/* Executive Summary */}
      <div className="bg-[#141923] border border-white/5 border-l-4 border-l-[#FFB800] rounded-r-xl p-5">
        <h4 className="text-xs font-bold text-[#FFB800] tracking-wider uppercase mb-2">Executive Summary</h4>
        <p className="text-sm text-gray-300 leading-relaxed font-medium">
          {data.executiveSummary}
        </p>
      </div>

      {/* Action Items Table */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Action Items</h3>
        <div className="overflow-x-auto rounded-xl border border-white/5 bg-[#141923]/40">
          <table className="w-full text-left border-collapse text-xs md:text-sm">
            <thead>
              <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider font-semibold">
                <th className="p-4">Task Description</th>
                <th className="p-4">Assignee</th>
                <th className="p-4">Deadline</th>
                <th className="p-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {data.actionItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-4 font-medium leading-relaxed">{item.task}</td>
                  <td className="p-4 font-bold text-[#FFB800]">{item.assignee}</td>
                  <td className="p-4 text-sky-400 font-semibold">{item.deadline}</td>
                  <td className="p-4 text-gray-400 text-xs leading-relaxed">{item.dependencyOrNote || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grid: Key Decisions & Issues/Risks */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Key Decisions */}
        <div className="bg-[#141923]/50 border border-white/5 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Key Decisions</h3>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
              Finalized
            </span>
          </div>
          <ul className="space-y-3 text-xs md:text-sm text-gray-300">
            {data.keyDecisions.map((item, idx) => (
              <li key={idx} className="flex gap-2.5 items-start">
                <span className="text-emerald-400 mt-1 shrink-0">•</span>
                <span className="leading-relaxed">
                  <strong className="text-white">{item.category}:</strong> {item.decision}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Issues & Risks */}
        <div className="bg-[#141923]/50 border border-white/5 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Issues & Risks</h3>
            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
              Critical
            </span>
          </div>
          <ul className="space-y-3 text-xs md:text-sm text-gray-300">
            {data.issuesAndRisks.map((item, idx) => (
              <li key={idx} className="flex gap-2.5 items-start">
                <span className="text-rose-400 mt-1 shrink-0">•</span>
                <span className="leading-relaxed">
                  <strong className="text-white">{item.category}:</strong> {item.risk}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Grid: Backlog & Next Meeting */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Backlog */}
        <div className="bg-[#141923]/50 border border-white/5 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Backlog (Future)</h3>
          <ul className="space-y-3 text-xs md:text-sm text-gray-300">
            {data.backlog.map((item, idx) => (
              <li key={idx} className="flex gap-2.5 items-start">
                <span className="text-[#FFB800] mt-1 shrink-0">•</span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Next Meeting */}
        <div className="bg-[#141923]/50 border border-white/5 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Next Meeting</h3>
          <div className="space-y-2">
            <h4 className="font-semibold text-white text-sm">{data.nextMeeting.title}</h4>
            <p className="text-xs md:text-sm text-gray-400 leading-relaxed">
              <span className="text-gray-500">Focus: </span>
              {data.nextMeeting.focus}
            </p>
          </div>
        </div>
      </div>

      {/* Generated Tickets Section */}
      {data.tickets && data.tickets.length > 0 && (
        <div className="space-y-4 pt-6 border-t border-white/5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFB800] tracking-wider uppercase">Generated Tickets</h3>
            <span className="text-xs text-gray-400">Ready for Jira</span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {data.tickets.map((ticket, idx) => (
              <div key={idx} className="bg-[#141923]/80 border border-white/5 rounded-xl p-5 flex flex-col justify-between hover:border-white/10 transition-colors">
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-bold text-white text-sm leading-tight pr-4">{ticket.title}</h4>
                    <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded shrink-0 ${
                      ticket.priority === 'HIGH' || ticket.priority === 'URGENT' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                      'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {ticket.priority}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed mb-4 line-clamp-3">
                    {ticket.description}
                  </p>
                </div>
                
                <button 
                  onClick={() => handleExport(idx)}
                  disabled={exported.includes(idx) || exportingTo === idx}
                  className={`w-full py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                    exported.includes(idx)
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-[#0052CC]/10 hover:bg-[#0052CC]/20 text-[#0052CC] border border-[#0052CC]/20"
                  }`}
                >
                  {exportingTo === idx ? (
                    "Pushing..."
                  ) : exported.includes(idx) ? (
                    "Exported"
                  ) : (
                    "Push to Jira"
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Muted Note */}
      {data.filterNote && (
        <div className="text-center text-[10px] md:text-xs text-gray-500 italic pt-4 border-t border-white/5">
          {data.filterNote}
        </div>
      )}
    </div>
  );
}
