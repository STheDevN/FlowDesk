"use client";

import { X, Wrench, Coffee, Bot } from "lucide-react";

interface UnderConstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  featureName: string;
}

export function UnderConstructionModal({ isOpen, onClose, title, featureName }: UnderConstructionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card-bg border border-white/10 rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header pattern */}
        <div className="h-24 bg-gradient-to-br from-primary/20 via-primary/5 to-transparent relative overflow-hidden flex items-center justify-center">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
          <div className="w-16 h-16 bg-card-bg rounded-2xl flex items-center justify-center shadow-lg border border-white/5 relative z-10 rotate-3">
            <Bot className="w-8 h-8 text-primary -rotate-3" />
          </div>
        </div>

        {/* Content */}
        <div className="p-6 text-center relative">
          <button 
            onClick={onClose}
            className="absolute top-2 right-2 text-gray-500 hover:text-white transition-colors p-2 rounded-full hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
          
          <h2 className="text-xl font-bold text-white mb-2">
            {title || "Whoops, we're building this!"}
          </h2>
          
          <div className="text-sm text-gray-400 space-y-4 mb-8">
            <p>
              You caught us! Our engineers (me) are currently downstairs soldering the wires and bribing the AI models with RAM to make <strong>{featureName}</strong> work flawlessly.
            </p>
            <p className="flex items-center justify-center gap-2 text-gray-300">
              <Coffee className="w-4 h-4 text-orange-400" />
              Check back soon, it's gonna be awesome.
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-white hover:bg-gray-200 text-black py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
          >
            <Wrench className="w-4 h-4" /> Got it, keep building!
          </button>
        </div>
      </div>
    </div>
  );
}
