"use client";

import { useState } from "react";
import { Hash, Check, Send, Loader2, AlertCircle } from "lucide-react";
import {
  fetchSlackChannelsAction,
  saveSlackChannelAction,
  sendTestSlackMessageAction,
} from "@/app/actions/slack";
import type { SlackChannelSummary } from "@/lib/integrations/slack";

export function SlackControls({
  initialChannelId,
  initialChannelName,
  canManage,
}: {
  initialChannelId?: string;
  initialChannelName?: string;
  canManage: boolean;
}) {
  const [channels, setChannels] = useState<SlackChannelSummary[]>([]);
  const [channelId, setChannelId] = useState(initialChannelId || "");
  const [channelName, setChannelName] = useState(initialChannelName || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoadChannels = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const list = await fetchSlackChannelsAction();
      setChannels(list);
      if (list.length > 0 && !channelId) {
        setChannelId(list[0].id);
        setChannelName(list[0].name);
      } else if (list.length === 0) {
        setMessage("No public Slack channels found.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load channels.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!channelId) return;
    setIsSaving(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const matched = channels.find((c) => c.id === channelId);
      const res = await saveSlackChannelAction(channelId, matched?.name || channelName || channelId);
      setChannelName(res.channelName);
      setMessage(`Default Slack channel set to #${res.channelName}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save channel.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const res = await sendTestSlackMessageAction();
      setMessage(`Test message delivered via ${res.deliveredVia}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send test message.");
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
      <div className="text-xs text-gray-400">
        Default channel:{" "}
        <span className="text-gray-200 font-medium">
          {channelName ? `#${channelName.replace(/^#/, "")}` : channelId || "None selected"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {canManage && (
          <button
            type="button"
            onClick={handleLoadChannels}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Hash className="w-3.5 h-3.5" />
            )}
            {channels.length > 0 ? "Refresh Channels" : "Select Channel"}
          </button>
        )}

        <button
          type="button"
          onClick={handleTest}
          disabled={isTesting}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E01E5A]/15 hover:bg-[#E01E5A]/25 text-pink-300 border border-[#E01E5A]/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isTesting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          Send Test
        </button>
      </div>

      {channels.length > 0 && canManage && (
        <div className="space-y-2 rounded-xl bg-black/30 border border-white/10 p-3">
          <select
            value={channelId}
            onChange={(e) => {
              const id = e.target.value;
              setChannelId(id);
              const found = channels.find((c) => c.id === id);
              setChannelName(found?.name || "");
            }}
            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
          >
            {channels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                #{ch.name} {ch.isMember ? "(bot joined)" : "(invite bot to post)"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !channelId}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Channel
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
