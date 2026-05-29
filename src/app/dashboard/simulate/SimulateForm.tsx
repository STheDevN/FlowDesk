"use client";

import { useState } from "react";
import { Sparkles, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { processMeetingTranscript } from "@/app/actions/ai";
import { useRouter } from "next/navigation";
import { UnderConstructionModal } from "@/components/UnderConstructionModal";
import { Bot } from "lucide-react";

export function SimulateForm() {
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleSimulate = async () => {
    if (!transcript.trim()) return;
    
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      await processMeetingTranscript(transcript);
      setSuccess(true);
      setTranscript("");
      setTimeout(() => {
        setSuccess(false);
        router.refresh();
      }, 1500);
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to process transcript";
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-card-bg border border-white/5 rounded-2xl p-6">
      <label className="block text-sm font-medium mb-3 text-gray-300">
        Raw Transcript
      </label>
      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        className="w-full h-64 bg-black/40 border border-white/10 rounded-xl p-4 text-sm font-mono text-gray-300 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all mb-6 resize-none"
        placeholder="Paste your meeting transcript here..."
      />

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-white mb-0.5">AI Processing Failed</h4>
            <p className="text-gray-300 text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-white/5 pt-6">
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10"
        >
          <Bot className="w-4 h-4 text-blue-400" />
          Join Meeting as Bot
        </button>
        
        <div className="flex items-center gap-4">
          <div className="text-xs text-gray-500 hidden sm:block">
            Powered by Google Gemini 2.5
          </div>
          
          <button
            onClick={handleSimulate}
            disabled={isProcessing || success || !transcript.trim()}
            className="bg-primary hover:bg-primary-hover text-black px-6 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing...
              </>
            ) : success ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Done! Loading...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Extract Actions
              </>
            )}
          </button>
        </div>
      </div>

      <UnderConstructionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Beep Boop, Bot Training!"
        featureName="the Automated Meeting Bot"
      />
    </div>
  );
}
