"use client";

import { useState, useRef, useEffect } from "react";
import { MoreVertical, Pencil, Trash2, Loader2, X, Check } from "lucide-react";

interface RecordMenuProps {
  recordId: string;
  currentTitle: string;
  onDelete: (id: string) => Promise<void>;
  onRename: (id: string, newTitle: string) => Promise<void>;
}

export function RecordMenu({ recordId, currentTitle, onDelete, onRename }: RecordMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [newTitle, setNewTitle] = useState(currentTitle);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close menu on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClick);
    }
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen]);

  // Focus input when renaming
  useEffect(() => {
    if (isRenaming && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isRenaming]);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsDeleting(true);
    try {
      await onDelete(recordId);
    } catch (error) {
      console.error("Delete failed:", error);
    } finally {
      setIsDeleting(false);
      setIsOpen(false);
    }
  };

  const handleRenameClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setNewTitle(currentTitle);
    setIsRenaming(true);
    setIsOpen(false);
  };

  const handleRenameSubmit = async (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!newTitle.trim() || newTitle.trim() === currentTitle) {
      setIsRenaming(false);
      return;
    }
    try {
      await onRename(recordId, newTitle.trim());
    } catch (error) {
      console.error("Rename failed:", error);
    } finally {
      setIsRenaming(false);
    }
  };

  const handleRenameCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsRenaming(false);
    setNewTitle(currentTitle);
  };

  if (isRenaming) {
    return (
      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") handleRenameSubmit(e);
            if (e.key === "Escape") {
              setIsRenaming(false);
              setNewTitle(currentTitle);
            }
          }}
          className="bg-black/60 border border-primary/40 rounded-md px-2 py-1 text-xs text-white focus:outline-none focus:border-primary w-48"
        />
        <button
          onClick={handleRenameSubmit}
          className="p-1 hover:bg-green-500/20 rounded transition-colors text-green-400 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleRenameCancel}
          className="p-1 hover:bg-red-500/20 rounded transition-colors text-red-400 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setIsOpen(!isOpen);
        }}
        className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-500 hover:text-gray-300 cursor-pointer"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-36 bg-[#1a1f2e] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          <button
            onClick={handleRenameClick}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-gray-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Rename
          </button>
          <div className="h-px bg-white/5" />
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
