"use client";

import { useState } from "react";
import { BookOpen, Check, Loader2, ExternalLink } from "lucide-react";
import { queueReportForConfluenceAction } from "@/app/actions/confluence";

export function ConfluencePublishButton({
  reportId,
  existingUrl,
}: {
  reportId: string;
  existingUrl?: string | null;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "queued">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQueue = async () => {
    setStatus("loading");
    setErrorMsg(null);
    try {
      await queueReportForConfluenceAction(reportId);
      setStatus("queued");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to queue Confluence publish.");
      setStatus("idle");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-white/5">
      {existingUrl && (
        <a
          href={existingUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:underline"
        >
          View on Confluence <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      <button
        type="button"
        onClick={handleQueue}
        disabled={status !== "idle"}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:cursor-not-allowed ${
          status === "queued"
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : "bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border-blue-500/20"
        }`}
      >
        {status === "loading" ? (
          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Queueing...</>
        ) : status === "queued" ? (
          <><Check className="w-3.5 h-3.5" /> Queued for Approval</>
        ) : (
          <><BookOpen className="w-3.5 h-3.5" /> {existingUrl ? "Update Confluence Page" : "Publish to Confluence"}</>
        )}
      </button>

      {errorMsg && <span className="text-xs text-red-400">{errorMsg}</span>}
    </div>
  );
}
