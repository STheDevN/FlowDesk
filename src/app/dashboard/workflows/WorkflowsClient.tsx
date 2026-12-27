"use client";

import { useState } from "react";
import { Plus, Trash2, Loader2, GitBranch, Layout, Hash, BookOpen, Users, AlertCircle } from "lucide-react";
import {
  createWorkflowRuleAction,
  deleteWorkflowRuleAction,
  toggleWorkflowRuleAction,
} from "@/app/actions/workflows";

export interface SerializedWorkflowRule {
  id: string;
  name: string;
  trigger: string;
  actions: string[];
  enabled: boolean;
  createdAt: string;
}

const ACTION_OPTIONS = [
  { id: "JIRA_TICKET", label: "Draft Jira Tickets", icon: Layout },
  { id: "GITHUB_ISSUE", label: "Draft GitHub Issues", icon: GitBranch },
  { id: "CONFLUENCE_PAGE", label: "Draft Confluence Minutes", icon: BookOpen },
  { id: "SLACK_MESSAGE", label: "Draft Slack Summary", icon: Hash },
  { id: "TEAMS_MESSAGE", label: "Draft Teams Summary", icon: Users },
] as const;

export function WorkflowsClient({
  rules,
  canManage,
}: {
  rules: SerializedWorkflowRule[];
  canManage: boolean;
}) {
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("MEETING_PROCESSED");
  const [selectedActions, setSelectedActions] = useState<string[]>([
    "JIRA_TICKET",
    "CONFLUENCE_PAGE",
    "SLACK_MESSAGE",
  ]);
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleAction = (id: string) => {
    setSelectedActions((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    if (!name.trim() || selectedActions.length === 0) return;
    setIsCreating(true);
    setErrorMsg(null);
    try {
      await createWorkflowRuleAction({ name, trigger, actions: selectedActions });
      setName("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create rule.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await toggleWorkflowRuleAction(id, enabled);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update rule.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await deleteWorkflowRuleAction(id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete rule.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {canManage && (
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white">Create Automation Rule</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Rule Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sprint Sync Full Loop"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Trigger</label>
              <select
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                <option value="MEETING_PROCESSED">When meeting transcript is processed</option>
                <option value="WEEKLY_CRON">Weekly scheduled sync (CRON_SECRET)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-2">
              Queue these actions for human approval:
            </label>
            <div className="flex flex-wrap gap-2">
              {ACTION_OPTIONS.map(({ id, label, icon: Icon }) => {
                const active = selectedActions.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleAction(id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? "bg-primary/15 text-primary border-primary/30"
                        : "bg-white/5 text-gray-400 border-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            disabled={isCreating || !name.trim() || selectedActions.length === 0}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isCreating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Create Rule
          </button>
        </div>
      )}

      <div className="space-y-3">
        {rules.length === 0 ? (
          <div className="bg-card-bg border border-white/5 rounded-2xl p-10 text-center text-sm text-gray-500">
            No workflow rules configured yet. You can still trigger the one-click &ldquo;Queue Full
            Workflow&rdquo; button directly inside any Meeting Action Tracker.
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="bg-card-bg border border-white/5 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white">{rule.name}</h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-gray-400">
                    {rule.trigger}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rule.actions.map((act) => (
                    <span
                      key={act}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20"
                    >
                      {act.replace("_", " ")}
                    </span>
                  ))}
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === rule.id}
                    onClick={() => handleToggle(rule.id, !rule.enabled)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      rule.enabled
                        ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                        : "bg-white/5 text-gray-400 border-white/10"
                    }`}
                  >
                    {rule.enabled ? "Enabled" : "Paused"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === rule.id}
                    onClick={() => handleDelete(rule.id)}
                    className="p-2 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
