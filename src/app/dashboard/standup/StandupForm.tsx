"use client";

import { useState } from "react";
import { Sparkles, Loader2, Copy, CheckCircle2, MessageSquare, Briefcase, Users, Hash, Clock, AlertTriangle, CheckSquare, AlertCircle } from "lucide-react";
import { generateStandupFormats, GeneratedFormats } from "@/app/actions/standup";

const formatConfig = [
  { key: "slackStandup", label: "Slack Standup", icon: Hash, color: "text-green-400", bg: "bg-green-500/10" },
  { key: "managerUpdate", label: "Manager Update", icon: Briefcase, color: "text-blue-400", bg: "bg-blue-500/10" },
  { key: "clientMessage", label: "Client-Safe Message", icon: Users, color: "text-purple-400", bg: "bg-purple-500/10" },
  { key: "jiraComment", label: "Jira Comment", icon: MessageSquare, color: "text-blue-400", bg: "bg-blue-500/10" },
  { key: "delayMessage", label: "Public Delay Message", icon: Clock, color: "text-orange-400", bg: "bg-orange-500/10" },
  { key: "escalation", label: "Escalation", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
  { key: "qaHandoff", label: "QA Handoff", icon: CheckSquare, color: "text-teal-400", bg: "bg-teal-500/10" },
] as const;

export function StandupForm() {
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedFormats | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!input.trim()) return;
    setIsGenerating(true);
    setResults(null);
    setErrorMsg(null);
    try {
      const data = await generateStandupFormats(input);
      setResults(data);
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to generate formats";
      setErrorMsg(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="grid md:grid-cols-2 gap-8">
      {/* Input Section */}
      <div>
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 h-full flex flex-col">
          <label className="block text-sm font-medium mb-3 text-gray-300">
            Raw Notes & Blockers
          </label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full flex-1 min-h-[200px] bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all mb-6 resize-none"
            placeholder="Paste your standup notes, blockers, and progress updates here..."
          />

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !input.trim()}
            className="w-full bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/50 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Tailoring Messages...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Generate 7 Formats
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results Section */}
      <div>
        {errorMsg && (
          <div className="border border-red-500/20 bg-red-500/10 rounded-2xl h-full flex flex-col items-center justify-center p-8 text-center text-red-400">
            <AlertCircle className="w-8 h-8 mb-4 text-red-400" />
            <h4 className="font-semibold text-white mb-2">Generation Failed</h4>
            <p className="text-xs text-gray-300 max-w-sm">{errorMsg}</p>
          </div>
        )}

        {!errorMsg && !results && !isGenerating && (
           <div className="border border-white/5 border-dashed bg-card-bg/30 rounded-2xl h-full flex flex-col items-center justify-center p-8 text-center text-gray-500">
             <MessageSquare className="w-8 h-8 mb-4 opacity-50" />
             <p className="text-sm">Click generate to translate your rough notes into perfect professional updates.</p>
           </div>
        )}

        {isGenerating && (
          <div className="border border-white/5 bg-card-bg rounded-2xl h-full flex flex-col items-center justify-center p-8 text-center">
             <Loader2 className="w-8 h-8 mb-4 text-purple-400 animate-spin" />
             <p className="text-sm text-purple-300 animate-pulse">Running audience filters...</p>
          </div>
        )}

        {results && (
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {formatConfig.map(({ key, label, icon: Icon, color, bg }) => (
              <div key={key} className="border border-white/5 bg-card-bg rounded-xl p-4 hover:border-white/10 transition-colors group">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-md ${bg} ${color}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className={`text-xs font-semibold ${color}`}>{label}</span>
                  </div>
                  <button
                    onClick={() => handleCopy(key, results[key as keyof GeneratedFormats])}
                    className="text-gray-500 hover:text-white transition-colors"
                  >
                    {copiedKey === key ? (
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-lg text-sm text-gray-300 whitespace-pre-wrap">
                  {results[key as keyof GeneratedFormats]}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
