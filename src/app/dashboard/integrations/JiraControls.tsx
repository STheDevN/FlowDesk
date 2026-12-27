"use client";

import { useState } from "react";
import { RefreshCw, FolderKanban, Check, Loader2, AlertCircle } from "lucide-react";
import {
  fetchJiraProjectsAction,
  saveJiraDefaultsAction,
  syncJiraNowAction,
} from "@/app/actions/jira";
import type { JiraProjectSummary } from "@/lib/integrations/jira";

export function JiraControls({
  initialProjectKey,
  initialProjectName,
  initialIssueType,
  siteUrl,
  canManage,
  lastSyncedAt,
}: {
  initialProjectKey?: string;
  initialProjectName?: string;
  initialIssueType?: string;
  siteUrl?: string;
  canManage: boolean;
  lastSyncedAt?: string | null;
}) {
  const [projects, setProjects] = useState<JiraProjectSummary[]>([]);
  const [projectKey, setProjectKey] = useState(initialProjectKey || "");
  const [projectName, setProjectName] = useState(initialProjectName || "");
  const [issueType, setIssueType] = useState(initialIssueType || "Task");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoadProjects = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const list = await fetchJiraProjectsAction();
      setProjects(list);
      if (list.length > 0 && !projectKey) {
        setProjectKey(list[0].key);
        setProjectName(list[0].name);
      } else if (list.length === 0) {
        setMessage("No Jira projects found on this Atlassian site.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load Jira projects.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!projectKey) return;
    setIsSaving(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const matched = projects.find((p) => p.key === projectKey);
      const res = await saveJiraDefaultsAction({
        projectKey,
        projectName: matched?.name || projectName,
        issueType,
      });
      setMessage(`Default target set to ${res.projectKey} (${res.issueType}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save Jira defaults.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const res = await syncJiraNowAction();
      setMessage(
        `Synced ${res.fetched} issue(s) from ${res.projectKey} (${res.localTicketsUpdated} local ticket(s) updated).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Jira sync failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
        <span>
          Default project:{" "}
          <span className="text-gray-200 font-mono font-medium">
            {projectKey || "None selected"}
          </span>{" "}
          {issueType && <span className="text-gray-500">({issueType})</span>}
        </span>
        {lastSyncedAt && (
          <span className="text-[11px] text-gray-500">
            Last sync: {new Date(lastSyncedAt).toLocaleString()}
          </span>
        )}
      </div>

      {siteUrl && (
        <div className="text-[11px] text-gray-500 truncate">
          Site: <span className="text-gray-400">{siteUrl}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canManage && (
          <button
            type="button"
            onClick={handleLoadProjects}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FolderKanban className="w-3.5 h-3.5" />
            )}
            {projects.length > 0 ? "Refresh Projects" : "Select Project"}
          </button>
        )}

        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing || !projectKey}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0052CC]/15 hover:bg-[#0052CC]/25 text-[#4C9AFF] border border-[#0052CC]/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSyncing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          Sync Statuses
        </button>
      </div>

      {projects.length > 0 && canManage && (
        <div className="space-y-2.5 rounded-xl bg-black/30 border border-white/10 p-3">
          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Jira Project</label>
            <select
              value={projectKey}
              onChange={(e) => {
                const key = e.target.value;
                setProjectKey(key);
                const found = projects.find((p) => p.key === key);
                setProjectName(found?.name || "");
              }}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.key}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-gray-400 mb-1">Default Issue Type</label>
            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
            >
              <option value="Task">Task</option>
              <option value="Bug">Bug</option>
              <option value="Story">Story</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !projectKey}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Jira Defaults
          </button>
        </div>
      )}

      {message && (
        <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
          {message}
        </div>
      )}

      {errorMsg && (
        <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
