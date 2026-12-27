"use client";

import { useState } from "react";
import { Check, Loader2, Send, ExternalLink } from "lucide-react";
import { postCommentToJiraAction } from "@/app/actions/jira";

export function JiraCommentButton({ content }: { content: string }) {
  const [open, setOpen] = useState(false);
  const [issueKey, setIssueKey] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [url, setUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePost = async () => {
    if (!issueKey.trim()) return;
    setStatus("loading");
    setErrorMsg(null);
    try {
      const res = await postCommentToJiraAction(issueKey.trim(), content);
      setUrl(res.url || null);
      setStatus("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to post comment.");
      setStatus("idle");
    }
  };

  if (status === "success") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <Check className="w-3.5 h-3.5" /> Commented on {issueKey.toUpperCase()}
        {url && (
          <a href={url} target="_blank" rel="noreferrer" className="hover:underline ml-1">
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </span>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0052CC]/10 hover:bg-[#0052CC]/20 text-[#4C9AFF] border border-[#0052CC]/20 cursor-pointer"
      >
        <Send className="w-3 h-3" /> Post to Jira
      </button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-1.5">
        <input
          value={issueKey}
          onChange={(e) => setIssueKey(e.target.value.toUpperCase())}
          placeholder="e.g. ENG-42"
          className="w-28 bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handlePost}
          disabled={status === "loading" || !issueKey.trim()}
          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#0052CC] hover:bg-[#0052CC]/90 text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          {status === "loading" ? <Loader2 className="w-3 h-3 animate-spin" /> : "Post"}
        </button>
      </div>
      {errorMsg && <p className="text-[11px] text-red-400">{errorMsg}</p>}
    </div>
  );
}
