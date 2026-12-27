"use client";

import { useState } from "react";
import { BookOpen, Check, Loader2, AlertCircle } from "lucide-react";
import {
  fetchConfluenceSpacesAction,
  saveConfluenceSpaceAction,
} from "@/app/actions/confluence";
import type { ConfluenceSpaceSummary } from "@/lib/integrations/confluence";

export function ConfluenceControls({
  initialSpaceId,
  initialSpaceKey,
  initialSpaceName,
  siteUrl,
  canManage,
}: {
  initialSpaceId?: string;
  initialSpaceKey?: string;
  initialSpaceName?: string;
  siteUrl?: string;
  canManage: boolean;
}) {
  const [spaces, setSpaces] = useState<ConfluenceSpaceSummary[]>([]);
  const [spaceId, setSpaceId] = useState(initialSpaceId || "");
  const [spaceKey, setSpaceKey] = useState(initialSpaceKey || "");
  const [spaceName, setSpaceName] = useState(initialSpaceName || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoadSpaces = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const list = await fetchConfluenceSpacesAction();
      setSpaces(list);
      if (list.length > 0 && !spaceId) {
        setSpaceId(list[0].id);
        setSpaceKey(list[0].key);
        setSpaceName(list[0].name);
      } else if (list.length === 0) {
        setMessage("No Confluence spaces found on this Atlassian site.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load spaces.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!spaceId) return;
    setIsSaving(true);
    setErrorMsg(null);
    setMessage(null);
    try {
      const found = spaces.find((s) => s.id === spaceId);
      const res = await saveConfluenceSpaceAction({
        spaceId,
        spaceKey: found?.key || spaceKey || spaceId,
        spaceName: found?.name || spaceName || spaceKey,
      });
      setSpaceKey(res.spaceKey);
      setSpaceName(res.spaceName);
      setMessage(`Default Confluence space set to ${res.spaceName} (${res.spaceKey}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save space.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
      <div className="text-xs text-gray-400">
        Default space:{" "}
        <span className="text-gray-200 font-medium">
          {spaceName ? `${spaceName} (${spaceKey})` : spaceId || "None selected"}
        </span>
      </div>

      {siteUrl && (
        <div className="text-[11px] text-gray-500 truncate">
          Site: <span className="text-gray-400">{siteUrl}</span>
        </div>
      )}

      {canManage && (
        <button
          type="button"
          onClick={handleLoadSpaces}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BookOpen className="w-3.5 h-3.5" />
          )}
          {spaces.length > 0 ? "Refresh Spaces" : "Select Space"}
        </button>
      )}

      {spaces.length > 0 && canManage && (
        <div className="space-y-2 rounded-xl bg-black/30 border border-white/10 p-3">
          <select
            value={spaceId}
            onChange={(e) => {
              const id = e.target.value;
              setSpaceId(id);
              const found = spaces.find((s) => s.id === id);
              setSpaceKey(found?.key || "");
              setSpaceName(found?.name || "");
            }}
            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
          >
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.key})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !spaceId}
            className="w-full py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Space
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
