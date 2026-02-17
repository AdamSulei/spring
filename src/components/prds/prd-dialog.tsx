"use client";

import React, { useState, useEffect, useCallback } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, LayoutTemplate, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProjectContext } from "@/components/project-provider";
import type { PrdType, PrdStatus } from "@/types";

interface PrdData {
  id: string;
  name: string;
  prd_type: PrdType;
  status: PrdStatus;
  content: string;
  feature_id?: string | null;
}

interface Template {
  id: string;
  name: string;
  description: string | null;
  prd_type: string;
  content: string;
  is_global: boolean;
}

interface FeatureOption {
  id: string;
  title: string;
}

interface PrdDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prd: PrdData | null;
  onSave: (data: {
    name: string;
    prdType: PrdType;
    content: string;
    status: PrdStatus;
    featureId?: string | null;
  }) => void;
}

export function PrdDialog({ open, onOpenChange, prd, onSave }: PrdDialogProps) {
  const { project } = useProjectContext();

  const [name, setName] = useState("");
  const [prdType, setPrdType] = useState<PrdType>("general");
  const [status, setStatus] = useState<PrdStatus>("draft");
  const [content, setContent] = useState("");
  const [featureId, setFeatureId] = useState<string | null>(null);
  const [features, setFeatures] = useState<FeatureOption[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  // Load features for selector
  const loadFeatures = useCallback(async () => {
    if (!project) return;
    try {
      const res = await fetch(`/api/features?projectId=${project.id}&pageSize=100`);
      const json = await res.json();
      const list = json.data?.data || json.data || [];
      setFeatures(list.map((f: Record<string, unknown>) => ({ id: f.id as string, title: f.title as string })));
    } catch {
      // ignore
    }
  }, [project]);

  // Load templates
  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    try {
      const url = project
        ? `/api/prd-templates?projectId=${project.id}`
        : "/api/prd-templates";
      const res = await fetch(url);
      const json = await res.json();
      if (json.data) setTemplates(json.data);
    } catch {
      // ignore
    } finally {
      setTemplatesLoading(false);
    }
  }, [project]);

  useEffect(() => {
    if (prd) {
      setName(prd.name);
      setPrdType(prd.prd_type);
      setStatus(prd.status);
      setContent(prd.content);
      setFeatureId(prd.feature_id || null);
      setShowTemplates(false);
    } else {
      setName("");
      setPrdType("general");
      setStatus("draft");
      setContent("");
      setFeatureId(null);
      setShowTemplates(false);
    }
  }, [prd, open]);

  useEffect(() => {
    if (open) {
      loadFeatures();
      if (!prd) loadTemplates();
    }
  }, [open, prd, loadFeatures, loadTemplates]);

  const applyTemplate = (template: Template) => {
    setContent(template.content);
    setPrdType((template.prd_type as PrdType) || "general");
    if (!name) setName(template.name.replace("תבנית ", ""));
    setShowTemplates(false);
  };

  const handleSave = () => {
    if (!name.trim() || !content.trim()) return;
    onSave({ name, prdType, content, status, featureId });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fade-in" />
        <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-surface-200 bg-white p-6 shadow-xl dark:border-surface-700 dark:bg-surface-800 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title className="text-lg font-semibold">
              {prd ? "עריכת PRD" : "PRD חדש"}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="rounded-md p-1.5 hover:bg-surface-100 dark:hover:bg-surface-700">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Template selector (only for new PRDs) */}
            {!prd && (
              <div>
                <button
                  onClick={() => setShowTemplates(!showTemplates)}
                  className="flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400 hover:underline mb-2"
                >
                  <LayoutTemplate className="h-4 w-4" />
                  {showTemplates ? "הסתר תבניות" : "בחר מתבנית"}
                </button>
                {showTemplates && (
                  <div className="rounded-lg border border-surface-200 bg-surface-50 dark:border-surface-700 dark:bg-surface-900 p-3 mb-3">
                    {templatesLoading ? (
                      <div className="flex items-center gap-2 text-sm text-surface-500 py-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        טוען תבניות...
                      </div>
                    ) : templates.length === 0 ? (
                      <p className="text-sm text-surface-500 py-2">אין תבניות זמינות</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {templates.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => applyTemplate(t)}
                            className="text-right rounded-lg border border-surface-200 bg-white p-3 hover:border-primary-300 hover:shadow-sm transition-all dark:border-surface-600 dark:bg-surface-800 dark:hover:border-primary-500"
                          >
                            <span className="text-sm font-medium block truncate">
                              {t.name}
                            </span>
                            {t.description && (
                              <span className="text-xs text-surface-500 block truncate mt-0.5">
                                {t.description}
                              </span>
                            )}
                            <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-700 text-surface-600 dark:text-surface-400">
                              {t.prd_type}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-sm font-medium mb-1.5">שם המסמך</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder="הזן שם מסמך PRD..."
              />
            </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Type */}
                    <div>
                      <label className="block text-sm font-medium mb-1.5">סוג</label>
                      <select
                        value={prdType}
                        onChange={(e) => setPrdType(e.target.value as PrdType)}
                        className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                      >
                        <option value="general">כללי</option>
                        <option value="frontend">Frontend</option>
                        <option value="backend">Backend</option>
                        <option value="database">Database</option>
                      </select>
                    </div>

                    {/* Status */}
                    <div>
                      <label className="block text-sm font-medium mb-1.5">סטטוס</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as PrdStatus)}
                        className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                      >
                        <option value="draft">טיוטה</option>
                        <option value="review">בסקירה</option>
                        <option value="approved">מאושר</option>
                        <option value="archived">בארכיון</option>
                      </select>
                    </div>
                  </div>

                  {/* Feature selector */}
                  <div>
                    <label className="block text-sm font-medium mb-1.5">שיוך לפיצ׳ר</label>
                    <select
                      value={featureId || ""}
                      onChange={(e) => setFeatureId(e.target.value || null)}
                      className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                    >
                      <option value="">ללא פיצ׳ר</option>
                      {features.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.title}
                        </option>
                      ))}
                    </select>
                  </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                תוכן (Markdown)
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200 min-h-[200px] resize-y font-mono"
                dir="rtl"
                placeholder="כתוב את תוכן ה-PRD כאן..."
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-surface-200 dark:border-surface-700">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              ביטול
            </Button>
            <Button
              onClick={handleSave}
              disabled={!name.trim() || !content.trim()}
            >
              {prd ? "עדכון" : "יצירה"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
