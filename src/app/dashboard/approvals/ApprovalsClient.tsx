"use client";

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Pencil,
  Loader2,
  ExternalLink,
  AlertCircle,
  Check,
  X,
  GitBranch,
  Layout,
  Hash,
  BookOpen,
  Users,
} from "lucide-react";
import {
  approveAndExecuteAction,
  approveBatchAction,
  rejectApprovalAction,
  updateApprovalItemAction,
} from "@/app/actions/approvals";

export interface SerializedApprovalItem {
  id: string;
  type: "JIRA_TICKET" | "GITHUB_ISSUE" | "CONFLUENCE_PAGE" | "SLACK_MESSAGE" | "TEAMS_MESSAGE";
  status: "PENDING_REVIEW" | "APPROVED" | "EXECUTING" | "EXECUTED" | "FAILED" | "REJECTED";
  title: string;
  payload: Record<string, unknown>;
  externalId: string | null;
  externalUrl: string | null;
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
  executedAt: string | null;
}

const TYPE_META: Record<
  SerializedApprovalItem["type"],
  { label: string; color: string; icon: typeof GitBranch }
> = {
  GITHUB_ISSUE: {
    label: "GitHub Issue",
    color: "text-gray-200 bg-white/10 border-white/15",
    icon: GitBranch,
  },
  JIRA_TICKET: {
    label: "Jira Ticket",
    color: "text-[#4C9AFF] bg-[#0052CC]/15 border-[#0052CC]/30",
    icon: Layout,
  },
  SLACK_MESSAGE: {
    label: "Slack Message",
    color: "text-pink-300 bg-[#E01E5A]/15 border-[#E01E5A]/30",
    icon: Hash,
  },
  CONFLUENCE_PAGE: {
    label: "Confluence Page",
    color: "text-blue-300 bg-blue-500/15 border-blue-500/30",
    icon: BookOpen,
  },
  TEAMS_MESSAGE: {
    label: "Teams Message",
    color: "text-[#8B8DD4] bg-[#6264A7]/15 border-[#6264A7]/30",
    icon: Users,
  },
};

const STATUS_STYLE: Record<SerializedApprovalItem["status"], string> = {
  PENDING_REVIEW: "text-amber-300 bg-amber-500/10 border-amber-500/20",
  APPROVED: "text-sky-300 bg-sky-500/10 border-sky-500/20",
  EXECUTING: "text-blue-300 bg-blue-500/10 border-blue-500/20",
  EXECUTED: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  FAILED: "text-red-300 bg-red-500/10 border-red-500/20",
  REJECTED: "text-gray-400 bg-white/5 border-white/10",
};

export function ApprovalsClient({
  items,
  githubRepos,
  defaultGitHubRepo,
  defaultJiraProjectKey,
}: {
  items: SerializedApprovalItem[];
  githubRepos: string[];
  defaultGitHubRepo?: string;
  defaultJiraProjectKey?: string;
}) {
  const [filter, setFilter] = useState<"PENDING" | "ALL" | "EXECUTED">("PENDING");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isBatchBusy, setIsBatchBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editRepo, setEditRepo] = useState("");
  const [editProjectKey, setEditProjectKey] = useState("");
  const [editPriority, setEditPriority] = useState("MEDIUM");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const visibleItems = items.filter((item) => {
    if (filter === "PENDING") return item.status === "PENDING_REVIEW" || item.status === "FAILED";
    if (filter === "EXECUTED") return item.status === "EXECUTED";
    return true;
  });

  const startEdit = (item: SerializedApprovalItem) => {
    setEditingId(item.id);
    setEditTitle(typeof item.payload.title === "string" ? item.payload.title : item.title);
    setEditDesc(
      typeof item.payload.description === "string"
        ? item.payload.description
        : typeof item.payload.content === "string"
        ? item.payload.content
        : ""
    );
    setEditRepo(
      typeof item.payload.repo === "string" ? item.payload.repo : defaultGitHubRepo || ""
    );
    setEditProjectKey(
      typeof item.payload.projectKey === "string"
        ? item.payload.projectKey
        : defaultJiraProjectKey || ""
    );
    setEditPriority(
      typeof item.payload.priority === "string" ? item.payload.priority : "MEDIUM"
    );
    setBanner(null);
  };

  const handleSaveEdit = async (item: SerializedApprovalItem) => {
    setBusyId(item.id);
    setBanner(null);
    try {
      await updateApprovalItemAction(item.id, {
        title: editTitle,
        ...(item.type === "SLACK_MESSAGE" || item.type === "TEAMS_MESSAGE"
          ? { content: editDesc }
          : { description: editDesc }),
        ...(item.type === "GITHUB_ISSUE" ? { repo: editRepo } : {}),
        ...(item.type === "JIRA_TICKET" ? { projectKey: editProjectKey } : {}),
        priority: editPriority,
      });
      setEditingId(null);
      setBanner({ type: "ok", text: "Updated draft item." });
    } catch (err) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Failed to save." });
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (id: string) => {
    setBusyId(id);
    setBanner(null);
    try {
      const res = await approveAndExecuteAction(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setBanner({
        type: "ok",
        text: res.externalUrl
          ? `Executed! Created ${res.externalId || "external item"}.`
          : "Executed successfully.",
      });
    } catch (err) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Execution failed." });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    setBusyId(id);
    setBanner(null);
    try {
      await rejectApprovalAction(id);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setBanner({ type: "ok", text: "Item rejected." });
    } catch (err) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Failed to reject." });
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchApprove = async () => {
    if (selectedIds.length === 0) return;
    setIsBatchBusy(true);
    setBanner(null);
    try {
      const results = await approveBatchAction(selectedIds);
      const okCount = results.filter((r) => r.success).length;
      const failCount = results.length - okCount;
      setSelectedIds([]);
      setBanner({
        type: failCount > 0 ? "err" : "ok",
        text: `Batch finished: ${okCount} executed, ${failCount} failed.`,
      });
    } finally {
      setIsBatchBusy(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-black/40 border border-white/10 p-1">
          {(["PENDING", "EXECUTED", "ALL"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab ? "bg-primary text-black" : "text-gray-400 hover:text-white"
              }`}
            >
              {tab === "PENDING" ? "Needs Review" : tab === "EXECUTED" ? "Executed" : "All"}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={handleBatchApprove}
            disabled={isBatchBusy}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isBatchBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            Approve & Execute ({selectedIds.length})
          </button>
        )}
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 p-3 rounded-xl text-xs border ${
            banner.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
              : "bg-red-500/10 border-red-500/20 text-red-300"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="bg-card-bg border border-white/5 rounded-2xl p-12 text-center text-gray-500 text-sm">
          Nothing in this view. Queue tickets from a Meeting Tracker to review them here before
          they hit external tools.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.icon;
            const actionable = item.status === "PENDING_REVIEW" || item.status === "FAILED";
            const isEditing = editingId === item.id;
            const isBusy = busyId === item.id || isBatchBusy;
            const targetRepo =
              typeof item.payload.repo === "string" && item.payload.repo
                ? item.payload.repo
                : defaultGitHubRepo;
            const targetProjectKey =
              typeof item.payload.projectKey === "string" && item.payload.projectKey
                ? item.payload.projectKey
                : defaultJiraProjectKey;

            return (
              <div
                key={item.id}
                className="bg-card-bg border border-white/5 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {actionable && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="mt-1 accent-primary"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.color}`}
                        >
                          <Icon className="w-3 h-3" /> {meta.label}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATUS_STYLE[item.status]}`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                        {item.type === "GITHUB_ISSUE" && targetRepo && (
                          <span className="text-[10px] font-mono text-gray-400 bg-black/30 px-2 py-0.5 rounded border border-white/5">
                            {targetRepo}
                          </span>
                        )}
                        {item.type === "JIRA_TICKET" && targetProjectKey && (
                          <span className="text-[10px] font-mono text-[#4C9AFF] bg-[#0052CC]/10 px-2 py-0.5 rounded border border-[#0052CC]/20">
                            {targetProjectKey}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Queued {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {item.externalUrl && (
                    <a
                      href={item.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      View {item.externalId || "Link"} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-3 bg-black/30 border border-white/10 rounded-xl p-4">
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">Title</label>
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">
                        Description / Message
                      </label>
                      <textarea
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        rows={4}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary resize-y"
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {item.type === "GITHUB_ISSUE" && (
                        <div>
                          <label className="block text-[11px] text-gray-400 mb-1">
                            Target Repository
                          </label>
                          {githubRepos.length > 0 ? (
                            <select
                              value={editRepo}
                              onChange={(e) => setEditRepo(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                            >
                              {githubRepos.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              value={editRepo}
                              onChange={(e) => setEditRepo(e.target.value)}
                              placeholder="owner/repo"
                              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono"
                            />
                          )}
                        </div>
                      )}
                      {item.type === "JIRA_TICKET" && (
                        <div>
                          <label className="block text-[11px] text-gray-400 mb-1">
                            Jira Project Key
                          </label>
                          <input
                            value={editProjectKey}
                            onChange={(e) => setEditProjectKey(e.target.value.toUpperCase())}
                            placeholder="e.g., ENG"
                            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">Priority</label>
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                        >
                          <option value="LOW">LOW</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="HIGH">HIGH</option>
                          <option value="URGENT">URGENT</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item)}
                        disabled={isBusy}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-black flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 text-gray-300 border border-white/10 flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-300 bg-black/30 border border-white/5 rounded-lg p-3 whitespace-pre-wrap">
                    {typeof item.payload.description === "string"
                      ? item.payload.description
                      : typeof item.payload.content === "string"
                      ? item.payload.content
                      : "No description provided."}
                  </p>
                )}

                {item.errorMessage && (
                  <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{item.errorMessage}</span>
                  </div>
                )}

                {actionable && !isEditing && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => handleApprove(item.id)}
                      disabled={isBusy}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      Approve &amp; Execute
                    </button>

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      disabled={isBusy}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReject(item.id)}
                      disabled={isBusy}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
