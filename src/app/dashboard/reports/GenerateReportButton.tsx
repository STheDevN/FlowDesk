"use client";

import { useState, useRef } from "react";
import { Sparkles, Loader2, AlertCircle, FileText, UploadCloud, FileType, Activity } from "lucide-react";
import { generateWeeklyReport, generateReportFromFile } from "@/app/actions/report";

export function GenerateReportButton() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState("");

  const handleGenerateActivity = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      await generateWeeklyReport();
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to generate report";
      setErrorMsg(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateInput = async () => {
    if (!selectedFile && !textInput.trim()) {
      setErrorMsg("Please provide text input or attach a file first.");
      return;
    }
    
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      if (selectedFile) formData.append("file", selectedFile);
      if (textInput.trim()) formData.append("textInput", textInput.trim());
      
      await generateReportFromFile(formData);
      
      setSelectedFile(null);
      setTextInput("");
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to generate report from input";
      setErrorMsg(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  return (
    <div className="bg-card-bg border border-white/5 rounded-2xl overflow-hidden mb-10">
      <div className="p-5 border-b border-white/5 bg-white/[0.02]">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Generate Impact Report
        </h3>
        <p className="text-xs text-gray-400 mt-1">Paste your notes, attach a document, or generate directly from your database activity.</p>
      </div>

      <div className="p-5">
        {errorMsg && (
          <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-2.5 rounded-lg mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Type or paste rough notes here..."
            className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-y min-h-[120px]"
          />

          <div className="flex items-center gap-4">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                selectedFile 
                  ? "bg-primary/10 text-primary border border-primary/20" 
                  : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10"
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
              />
              {selectedFile ? (
                <>
                  <FileType className="w-4 h-4" />
                  <span className="truncate max-w-[150px]">{selectedFile.name}</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" /> Attach File
                </>
              )}
            </button>

            <button
              onClick={handleGenerateInput}
              disabled={isGenerating || (!selectedFile && !textInput.trim())}
              className="bg-primary hover:bg-primary-hover text-black px-6 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Compiling...</>
              ) : (
                <><Sparkles className="w-4 h-4" /> Generate from Input</>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 bg-black/20 p-5 flex items-center justify-between">
        <p className="text-xs text-gray-400">Or let AI pull your recent PRs, tickets, and action items automatically.</p>
        <button
          onClick={handleGenerateActivity}
          disabled={isGenerating}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-gray-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
        >
          {isGenerating ? (
            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Fetching Data...</>
          ) : (
            <><Activity className="w-3.5 h-3.5" /> Generate from Activity</>
          )}
        </button>
      </div>
    </div>
  );
}
