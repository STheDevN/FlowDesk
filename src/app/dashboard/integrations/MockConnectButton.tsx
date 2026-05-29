"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { UnderConstructionModal } from "@/components/UnderConstructionModal";

export function MockConnectButton({ appName }: { appName: string }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button 
        onClick={() => setIsModalOpen(true)}
        className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-white text-black hover:bg-gray-200"
      >
        <Plus className="w-4 h-4" /> Connect to {appName}
      </button>

      <UnderConstructionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={`Securing ${appName} API Keys...`}
        featureName={`the ${appName} OAuth Integration`}
      />
    </>
  );
}
