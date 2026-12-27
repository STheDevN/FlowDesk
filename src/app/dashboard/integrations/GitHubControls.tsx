"use client";

import { useState } from "react";
import { RefreshCw, FolderGit2, Check, Loader2, AlertCircle } from "lucide-react";
import {
  fetchGitHubReposAction,
  saveGitHubReposAction,
  syncGitHubNowAction,
} from "@/app/actions/github";
import type { GitHubRepoSummary } from "@/lib/integrations/github";

export function GitHubControls({
  initialSelected,
  initialDefault,
  canManage,
  lastSyncedAt,
}: {
  initialSelected: string[];
  initialDefault?: string;
  canManage: boolean;
  lastSyncedAt?: string | null;
}) {
  const [repos, setRepos] = useState<GitHubRepoSummary[]>([]);
  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [defaultRepo, setDefaultRepo] = useState<string>(initialDefault || initialSelected[0] || "");
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoadRepos = async () => {
    setIsLoadingRepos(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const list = await fetchGitHubReposAction();
      setRepos(list);
      if (list.length === 0) setMessage("No repositories returned by GitHub.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load repositories.");
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const toggleRepo = (fullName: string) => {
    setSelected((prev) => {
      if (prev.includes(fullName)) {
        const next = prev.filter((r) => r !== fullName);
        if (defaultRepo === fullName) setDefaultRepo(next[0] || "");
        return next;
      }
      if (!defaultRepo) setDefaultRepo(fullName);
      return [...prev, fullName];
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const res = await saveGitHubReposAction(selected, defaultRepo);
      setSelected(res.selectedRepos);
      if (res.defaultRepo) setDefaultRepo(res.defaultRepo);
      setMessage(`Saved ${res.selectedRepos.length} tracked repository(ies).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save repositories.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const res = await syncGitHubNowAction();
      setMessage(
        `Synced ${res.reposSynced} repo(s): ${res.commitsSynced} commits, ${res.prsSynced} PRs, ${res.issuesSynced} issues.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
        <span>
          Tracked repos:{" "}
          <span className="text-gray-200 font-medium">
            {selected.length > 0 ? selected.join(", ") : "None selected"}
          </span>
        </span>
        {lastSyncedAt && (
          <span className="text-[11px] text-gray-500">
            Last sync: {new Date(lastSyncedAt).toLocaleString()}
          </span>
        )}
      </div>

      {defaultRepo && (
        <div className="text-[11px] text-gray-500">
          Default target for new issues:{" "}
          <span className="text-gray-300 font-mono">{defaultRepo}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canManage && (
          <button
            type="button"
            onClick={handleLoadRepos}
            disabled={isLoadingRepos}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isLoadingRepos ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FolderGit2 className="w-3.5 h-3.5" />
            )}
            {repos.length > 0 ? "Refresh Repos" : "Select Repos"}
          </button>
        )}

        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing || selected.length === 0}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSyncing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          Sync Now
        </button>
      </div>

      {repos.length > 0 && canManage && (
        <div className="space-y-2 rounded-xl bg-black/30 border border-white/10 p-3">
          <p className="text-[11px] text-gray-400">
            Select up to 5 repositories to sync commits, PRs, and issues:
          </p>
          <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
            {repos.map((repo) => {
              const checked = selected.includes(repo.fullName);
              return (
                <div
                  key={repo.id}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-xs"
                >
                  <label className="flex items-center gap-2 cursor-pointer flex-1 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRepo(repo.fullName)}
                      className="accent-primary"
                    />
                    <span className="text-gray-200 truncate font-mono">{repo.fullName}</span>
                    {repo.private && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300">
                        private
                      </span>
                    )}
                  </label>
                  {checked && (
                    <button
                      type="button"
                      onClick={() => setDefaultRepo(repo.fullName)}
                      className={`text-[10px] px-2 py-0.5 rounded border cursor-pointer ${
                        defaultRepo === repo.fullName
                          ? "bg-primary/20 text-primary border-primary/30"
                          : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                      }`}
                    >
                      {defaultRepo === repo.fullName ? "Default" : "Set Default"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Repository Selection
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
