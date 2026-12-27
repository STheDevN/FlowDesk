"use client";

import { useRef, useState } from "react";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Mic,
  UploadCloud,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { processMeetingAudio, processMeetingTranscript } from "@/app/actions/ai";

export function SimulateForm({
  remainingQuota,
  dailyLimit,
}: {
  remainingQuota?: number;
  dailyLimit?: number;
}) {
  const [mode, setMode] = useState<"paste" | "audio">("paste");
  const [transcript, setTranscript] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleSubmit = async () => {
    if (!consentConfirmed) {
      setErrorMsg("Please confirm participant consent before processing.");
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    try {
      if (mode === "paste") {
        if (!transcript.trim()) {
          setIsProcessing(false);
          return;
        }
        await processMeetingTranscript(transcript, {
          platform: "MANUAL",
          source: "PASTE",
          consentConfirmed: true,
        });
        setTranscript("");
      } else {
        if (!audioFile) {
          setIsProcessing(false);
          return;
        }
        const formData = new FormData();
        formData.append("audio", audioFile);
        formData.append("consentConfirmed", "true");
        await processMeetingAudio(formData);
        setAudioFile(null);
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsProcessing(false);
        router.refresh();
      }, 1200);
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to process meeting content";
      setErrorMsg(msg);
      setIsProcessing(false);
    }
  };

  const canSubmit =
    !isProcessing &&
    !success &&
    consentConfirmed &&
    (mode === "paste" ? Boolean(transcript.trim()) : Boolean(audioFile));

  return (
    <div className="bg-card-bg border border-white/5 rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-black/40 border border-white/10 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("paste");
              setErrorMsg(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "paste"
                ? "bg-primary text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Paste Transcript
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("audio");
              setErrorMsg(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "audio"
                ? "bg-primary text-black"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Upload Audio (Whisper)
          </button>
        </div>

        {remainingQuota !== undefined && dailyLimit !== undefined && (
          <span className="text-xs text-gray-400 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            AI Quota: <span className="text-white font-semibold">{remainingQuota}</span> /{" "}
            {dailyLimit} left today
          </span>
        )}
      </div>

      {mode === "paste" ? (
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">
            Meeting Transcript
          </label>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            className="w-full h-64 bg-black/40 border border-white/10 rounded-xl p-4 text-sm font-mono text-gray-300 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all resize-none"
            placeholder="Paste your meeting transcript here..."
          />
        </div>
      ) : (
        <div className="border border-dashed border-white/15 rounded-xl bg-black/30 p-8 text-center">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".mp3,.m4a,.wav,.webm,.ogg,.flac,.mp4,.mpeg"
            onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
          />
          <UploadCloud className="w-8 h-8 text-primary mx-auto mb-3" />
          <p className="text-sm text-gray-200 font-medium mb-1">
            {audioFile ? audioFile.name : "Upload a meeting audio recording"}
          </p>
          <p className="text-xs text-gray-500 mb-4">
            Max 25 MB · Transcribed via Groq Whisper free tier (requires GROQ_API_KEY)
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors cursor-pointer"
          >
            {audioFile ? "Choose Different File" : "Select Audio File"}
          </button>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-gray-400 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={consentConfirmed}
          onChange={(e) => setConsentConfirmed(e.target.checked)}
          className="mt-0.5 accent-primary"
        />
        <span>
          I confirm all meeting participants consented to processing this transcript/audio with AI
          providers (Groq / Gemini).
        </span>
      </label>

      {errorMsg && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-white mb-0.5">AI Processing Failed</h4>
            <p className="text-gray-300 text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-6">
        <p className="text-xs text-gray-500">
          Groq primary · Gemini fallback · External actions require approval
        </p>

        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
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
  );
}
