"use client";

import { useState } from "react";
import { Users, Check, Send, Loader2, AlertCircle, ShieldAlert } from "lucide-react";
import {
  checkTeamsTranscriptAccessAction,
  fetchJoinedTeamsAction,
  fetchTeamsChannelsAction,
  saveTeamsChannelAction,
  sendTestTeamsMessageAction,
} from "@/app/actions/teams";
import type { TeamsChannelSummary, TeamsTeamSummary } from "@/lib/integrations/teams";

export function TeamsControls({
  initialTeamId,
  initialTeamName,
  initialChannelId,
  initialChannelName,
  canManage,
}: {
  initialTeamId?: string;
  initialTeamName?: string;
  initialChannelId?: string;
  initialChannelName?: string;
  canManage: boolean;
}) {
  const [teams, setTeams] = useState<TeamsTeamSummary[]>([]);
  const [channels, setChannels] = useState<TeamsChannelSummary[]>([]);
  const [teamId, setTeamId] = useState(initialTeamId || "");
  const [teamName, setTeamName] = useState(initialTeamName || "");
  const [channelId, setChannelId] = useState(initialChannelId || "");
  const [channelName, setChannelName] = useState(initialChannelName || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadChannelsForTeam = async (nextTeamId: string) => {
    const chList = await fetchTeamsChannelsAction(nextTeamId);
    setChannels(chList);
    if (chList.length > 0) {
      setChannelId(chList[0].id);
      setChannelName(chList[0].displayName);
    } else {
      setChannelId("");
      setChannelName("");
    }
  };

  const handleLoadTeams = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const list = await fetchJoinedTeamsAction();
      setTeams(list);
      if (list.length > 0) {
        const chosen = list.find((t) => t.id === teamId) || list[0];
        setTeamId(chosen.id);
        setTeamName(chosen.displayName);
        await loadChannelsForTeam(chosen.id);
      } else {
        setMessage("No joined Teams found for this Microsoft account.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load Teams.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTeamChange = async (nextId: string) => {
    const found = teams.find((t) => t.id === nextId);
    setTeamId(nextId);
    setTeamName(found?.displayName || "");
    setErrorMsg(null);
    try {
      await loadChannelsForTeam(nextId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load channels.");
    }
  };

  const handleSave = async () => {
    if (!teamId || !channelId) return;
    setIsSaving(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const foundTeam = teams.find((t) => t.id === teamId);
      const foundChannel = channels.find((c) => c.id === channelId);
      const res = await saveTeamsChannelAction({
        teamId,
        teamName: foundTeam?.displayName || teamName,
        channelId,
        channelName: foundChannel?.displayName || channelName,
      });
      setMessage(`Default target set to ${res.teamName} → #${res.channelName}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save Teams channel.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      await sendTestTeamsMessageAction();
      setMessage("Test message sent to Microsoft Teams channel.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send test message.");
    } finally {
      setIsTesting(false);
    }
  };

  const handleCheckTranscripts = async () => {
    setIsChecking(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const res = await checkTeamsTranscriptAccessAction();
      if (res.eligible) {
        setMessage(res.message);
      } else {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not check transcript eligibility.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
      <div className="text-xs text-gray-400">
        Target channel:{" "}
        <span className="text-gray-200 font-medium">
          {teamName && channelName ? `${teamName} → ${channelName}` : "None selected"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {canManage && (
          <button
            type="button"
            onClick={handleLoadTeams}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Users className="w-3.5 h-3.5" />
            )}
            {teams.length > 0 ? "Refresh Teams" : "Select Channel"}
          </button>
        )}

        <button
          type="button"
          onClick={handleTest}
          disabled={isTesting || !teamId || !channelId}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6264A7]/20 hover:bg-[#6264A7]/30 text-[#A5A7E8] border border-[#6264A7]/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isTesting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Send Test
        </button>

        <button
          type="button"
          onClick={handleCheckTranscripts}
          disabled={isChecking}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isChecking ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5" />
          )}
          Check Transcripts
        </button>
      </div>

      {teams.length > 0 && canManage && (
        <div className="space-y-2 rounded-xl bg-black/30 border border-white/10 p-3">
          <select
            value={teamId}
            onChange={(e) => handleTeamChange(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.displayName}
              </option>
            ))}
          </select>
          <select
            value={channelId}
            onChange={(e) => {
              const id = e.target.value;
              setChannelId(id);
              const found = channels.find((c) => c.id === id);
              setChannelName(found?.displayName || "");
            }}
            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
          >
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.displayName}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !teamId || !channelId}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Teams Target
          </button>
        </div>
      )}

      {message && (
        <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
          {message}
        </div>
      )}

      {errorMsg && (
        <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
