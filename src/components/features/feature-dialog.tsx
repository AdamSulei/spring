"use client";

import React, { useState, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import type { Feature, FeatureStatus, Priority } from "@/types";

interface FeatureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: Feature | null;
  onSave: (data: Partial<Feature>) => void;
  onDelete?: (featureId: string) => void;
}

export function FeatureDialog({
  open,
  onOpenChange,
  feature,
  onSave,
  onDelete,
}: FeatureDialogProps) {
  const { t } = useTranslation("features");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [status, setStatus] = useState<FeatureStatus>("planning");
  const [tagsInput, setTagsInput] = useState("");
  const [estimatedEffort, setEstimatedEffort] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (feature) {
      setTitle(feature.title);
      setDescription(feature.description || "");
      setPriority(feature.priority);
      setStatus(feature.status);
      setTagsInput(feature.tags.join(", "));
      setEstimatedEffort(feature.estimatedEffort || "");
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("planning");
      setTagsInput("");
      setEstimatedEffort("");
    }
    setConfirmDelete(false);
  }, [feature, open]);

  const handleSave = () => {
    if (!title.trim()) return;
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    onSave({ title, description, priority, status, tags, estimatedEffort });
  };

  const handleDelete = () => {
    if (!feature || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    onDelete(feature.id);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fade-in" />
        <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg rounded-xl border border-surface-200 bg-white p-6 shadow-xl dark:border-surface-700 dark:bg-surface-800 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title className="text-lg font-semibold">
              {feature ? t("editFeature") : t("newFeature")}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="rounded-md p-1.5 hover:bg-surface-100 dark:hover:bg-surface-700">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium mb-1.5">{t("fields.title")}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder={t("fields.titlePlaceholder")}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1.5">{t("fields.description")}</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200 min-h-[80px] resize-none"
                dir="rtl"
                placeholder={t("fields.descriptionPlaceholder")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Priority */}
              <div>
                <label className="block text-sm font-medium mb-1.5">{t("fields.priority")}</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="low">{t("priorities.low")}</option>
                  <option value="medium">{t("priorities.medium")}</option>
                  <option value="high">{t("priorities.high")}</option>
                  <option value="urgent">{t("priorities.urgent")}</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium mb-1.5">{t("fields.status")}</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FeatureStatus)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="planning">{t("statuses.planning")}</option>
                  <option value="in_progress">{t("statuses.in_development")}</option>
                  <option value="completed">{t("statuses.completed")}</option>
                  <option value="archived">{t("statuses.archived")}</option>
                </select>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium mb-1.5">{t("fields.tags")}</label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder="ליבה, UI, API..."
              />
            </div>

            {/* Estimate */}
            <div>
              <label className="block text-sm font-medium mb-1.5">{t("fields.estimate")}</label>
              <input
                type="text"
                value={estimatedEffort}
                onChange={(e) => setEstimatedEffort(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder="לדוגמה: 2d, 1w"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-surface-200 dark:border-surface-700">
            {/* Delete button (only for existing features) */}
            {feature && onDelete ? (
              <Button
                variant="outline"
                onClick={handleDelete}
                className={
                  confirmDelete
                    ? "text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-900/20"
                    : "text-surface-500 hover:text-red-600"
                }
              >
                <Trash2 className="h-4 w-4 ml-1" />
                {confirmDelete ? t("actions.confirmDelete") : t("actions.delete")}
              </Button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t("actions.cancel")}
              </Button>
              <Button onClick={handleSave} disabled={!title.trim()}>
                {feature ? t("actions.update") : t("actions.create")}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
