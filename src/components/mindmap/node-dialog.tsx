"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import type { MindmapNode } from "@/types";

interface NodeDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { title: string; content: string; type: MindmapNode["type"] }) => void;
  initialData?: { title: string; content?: string; type: MindmapNode["type"] };
  mode: "create" | "edit";
}

export function NodeDialog({ open, onClose, onSave, initialData, mode }: NodeDialogProps) {
  const { t } = useTranslation("mindmap");
  const [title, setTitle] = useState(initialData?.title || "");
  const [content, setContent] = useState(initialData?.content || "");
  const [type, setType] = useState<MindmapNode["type"]>(initialData?.type || "secondary");

  useEffect(() => {
    if (open) {
      setTitle(initialData?.title || "");
      setContent(initialData?.content || "");
      setType(initialData?.type || "secondary");
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ title: title.trim(), content: content.trim(), type });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-surface-800 mx-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">
            {mode === "create" ? t("dialog.addTitle") : t("dialog.editTitle")}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-surface-100 dark:hover:bg-surface-700">
            <X className="h-5 w-5 text-surface-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">{t("dialog.titleField")}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("dialog.titlePlaceholder")}
              required
              className="h-10 w-full rounded-lg border border-surface-200 bg-surface-50 px-3 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-700 dark:text-surface-200"
            />
          </div>

          {/* Type */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">{t("dialog.typeField")}</label>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { value: "primary", label: t("node.primary"), color: "bg-primary-100 dark:bg-primary-900 border-primary-400" },
                  { value: "secondary", label: t("node.secondary"), color: "bg-accent-100 dark:bg-accent-900 border-accent-400" },
                  { value: "bridge", label: t("node.bridge"), color: "bg-surface-100 dark:bg-surface-700 border-surface-400" },
                  { value: "tertiary", label: t("node.tertiary"), color: "bg-green-100 dark:bg-green-900 border-green-400" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`rounded-lg border-2 px-2 py-1.5 text-xs font-medium transition-all ${opt.color} ${
                    type === opt.value
                      ? "ring-2 ring-primary-500 ring-offset-1"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">{t("dialog.contentField")}</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t("dialog.contentPlaceholder")}
              rows={3}
              className="w-full rounded-lg border border-surface-200 bg-surface-50 p-3 text-sm outline-none transition-colors focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-700 dark:text-surface-200 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" className="flex-1">
              {mode === "create" ? t("dialog.add") : t("dialog.save")}
            </Button>
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              {t("dialog.cancel")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
