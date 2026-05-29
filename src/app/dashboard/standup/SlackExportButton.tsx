"use client";

import { useState } from "react";
import { sendStandupToSlack } from "@/app/actions/integrations";
import { Hash, Check } from "lucide-react";

export function SlackExportButton({ reportId, formatKey, content }: { reportId: string, formatKey: string, content: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  const handleExport = async () => {
    setStatus("loading");
    try {
      await sendStandupToSlack(reportId, formatKey, content);
      setStatus("success");
    } catch (error: any) {
      alert(error.message);
      setStatus("idle");
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={status !== "idle"}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
        status === "success" 
          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
          : "bg-[#E01E5A]/10 hover:bg-[#E01E5A]/20 text-[#E01E5A] border-[#E01E5A]/20"
      }`}
    >
      {status === "loading" ? (
        "Sending..."
      ) : status === "success" ? (
        <><Check className="w-3.5 h-3.5" /> Sent to Slack</>
      ) : (
        <><Hash className="w-3.5 h-3.5" /> Send to #dev</>
      )}
    </button>
  );
}
