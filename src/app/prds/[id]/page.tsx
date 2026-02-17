"use client";

import React, { useEffect, useState, useMemo, use, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Save,
  Loader2,
  Clock,
  FileText,
  History,
  AlertCircle,
  Check,
  Download,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MarkdownEditor } from "@/components/prds/markdown-editor";
import { useAuth } from "@/hooks/use-auth";
import { createClient } from "@/lib/supabase/client";

interface PrdData {
  id: string;
  name: string;
  prd_type: string;
  content: string;
  version: number;
  status: string;
  created_at: string;
  updated_at: string;
  feature_id?: string;
  project_id: string;
}

interface PrdVersionData {
  id: string;
  version: number;
  change_summary: string;
  created_at: string;
}

const AUTO_SAVE_DELAY = 5000; // 5 seconds

export default function PrdDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [prd, setPrd] = useState<PrdData | null>(null);
  const [content, setContent] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("draft");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [versions, setVersions] = useState<PrdVersionData[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [lastAutoSave, setLastAutoSave] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const savedContentRef = useRef<string>("");
  const savedNameRef = useRef<string>("");

  // Load PRD
  useEffect(() => {
    const loadPrd = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("prds")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        setError("PRD לא נמצא");
        setLoading(false);
        return;
      }

      setPrd(data as PrdData);
      setContent(data.content);
      setName(data.name);
      setStatus(data.status);
      savedContentRef.current = data.content;
      savedNameRef.current = data.name;
      setLoading(false);

      // Load versions
      const { data: versionsData } = await supabase
        .from("prd_versions")
        .select("id, version, change_summary, created_at")
        .eq("prd_id", id)
        .order("version", { ascending: false });

      if (versionsData) {
        setVersions(versionsData as PrdVersionData[]);
      }
    };

    loadPrd();
  }, [id, supabase]);

  // Track changes
  useEffect(() => {
    if (!prd) return;
    setHasChanges(content !== prd.content || name !== prd.name || status !== prd.status);
  }, [content, name, status, prd]);

  // Save PRD
  const handleSave = useCallback(async (isAutoSave = false) => {
    if (!prd || !user) return;
    if (saving) return;

    // For auto-save, only save if content actually changed from last save
    if (isAutoSave && content === savedContentRef.current && name === savedNameRef.current) {
      return;
    }

    setSaving(true);

    try {
      // If content changed, create a version snapshot first
      if (content !== savedContentRef.current) {
        await supabase.from("prd_versions").insert({
          prd_id: prd.id,
          version: prd.version,
          content: savedContentRef.current,
          change_summary: isAutoSave ? `שמירה אוטומטית - גרסה ${prd.version}` : `גרסה ${prd.version}`,
          created_by: user.id,
        });
      }

      // Update PRD
      const newVersion = content !== savedContentRef.current ? prd.version + 1 : prd.version;
      const { error: updateError } = await supabase
        .from("prds")
        .update({
          name,
          content,
          status,
          version: newVersion,
          updated_at: new Date().toISOString(),
        })
        .eq("id", prd.id);

      if (updateError) throw new Error(updateError.message);

      savedContentRef.current = content;
      savedNameRef.current = name;
      setPrd({ ...prd, name, content, status, version: newVersion });
      setHasChanges(false);

      if (isAutoSave) {
        setLastAutoSave(new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }));
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }

      // Reload versions
      const { data: versionsData } = await supabase
        .from("prd_versions")
        .select("id, version, change_summary, created_at")
        .eq("prd_id", id)
        .order("version", { ascending: false });

      if (versionsData) {
        setVersions(versionsData as PrdVersionData[]);
      }
    } catch (err) {
      if (!isAutoSave) {
        setError(err instanceof Error ? err.message : "שגיאה בשמירה");
      }
    } finally {
      setSaving(false);
    }
  }, [prd, user, content, name, status, saving, supabase, id]);

  // Auto-save: debounced save after content changes
  useEffect(() => {
    if (!autoSaveEnabled || !hasChanges || !prd) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, AUTO_SAVE_DELAY);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [content, name, autoSaveEnabled, hasChanges, prd, handleSave]);

  // Keyboard shortcut: Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  // Restore version
  const restoreVersion = async (versionId: string) => {
    const { data: versionData } = await supabase
      .from("prd_versions")
      .select("content")
      .eq("id", versionId)
      .single();

    if (versionData) {
      setContent(versionData.content);
      setShowVersions(false);
    }
  };

  // Export as Markdown
  const handleExport = () => {
    if (!prd) return;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.replace(/[^a-zA-Z0-9א-ת\s-_]/g, "")}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Delete PRD
  const handleDelete = async () => {
    if (!prd) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      await fetch(`/api/prds/${prd.id}`, { method: "DELETE" });
      router.push("/prds");
    } catch {
      setError("שגיאה במחיקת ה-PRD");
    }
  };

  const statusLabels: Record<string, { label: string; color: string }> = {
    draft: { label: "טיוטה", color: "bg-surface-200 text-surface-700 dark:bg-surface-700 dark:text-surface-300" },
    review: { label: "בסקירה", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300" },
    approved: { label: "מאושר", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" },
    archived: { label: "בארכיון", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300" },
  };

  const typeLabels: Record<string, string> = {
    frontend: "Frontend",
    backend: "Backend",
    database: "Database",
    general: "כללי",
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error || !prd) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <AlertCircle className="h-8 w-8 text-red-500" />
        <p className="text-sm text-red-600 dark:text-red-400">{error || "PRD לא נמצא"}</p>
        <Button onClick={() => router.push("/prds")} variant="outline">
          <ArrowRight className="h-4 w-4 ml-2" />
          חזרה לרשימה
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            onClick={() => router.push("/prds")}
            variant="ghost"
            size="icon"
          >
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-xl font-bold bg-transparent outline-none border-b border-transparent hover:border-surface-300 focus:border-primary-500 transition-colors"
              />
              <Badge className={statusLabels[status]?.color || ""}>
                {statusLabels[status]?.label || status}
              </Badge>
              <Badge variant="outline">
                {typeLabels[prd.prd_type] || prd.prd_type}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-surface-500">
              <span className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                גרסה {prd.version}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(prd.updated_at).toLocaleDateString("he-IL")}
              </span>
              {autoSaveEnabled && lastAutoSave && (
                <span className="text-green-600 dark:text-green-400">
                  שמירה אוטומטית: {lastAutoSave}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Auto-save toggle */}
          <button
            onClick={() => setAutoSaveEnabled(!autoSaveEnabled)}
            className={`text-xs px-2 py-1 rounded-md transition-colors ${
              autoSaveEnabled
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-surface-100 text-surface-500 dark:bg-surface-800 dark:text-surface-400"
            }`}
          >
            {autoSaveEnabled ? "שמירה אוטומטית" : "שמירה ידנית"}
          </button>

          {/* Status selector */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-surface-200 bg-white px-2 text-sm dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          >
            <option value="draft">טיוטה</option>
            <option value="review">בסקירה</option>
            <option value="approved">מאושר</option>
            <option value="archived">ארכיון</option>
          </select>

          <Button
            onClick={() => setShowVersions(!showVersions)}
            variant="outline"
            size="sm"
          >
            <History className="h-4 w-4 ml-1" />
            היסטוריה ({versions.length})
          </Button>

          <Button
            onClick={handleExport}
            variant="outline"
            size="sm"
          >
            <Download className="h-4 w-4 ml-1" />
            ייצוא
          </Button>

          <Button
            onClick={handleDelete}
            variant="outline"
            size="sm"
            className={
              confirmDelete
                ? "text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400"
                : "text-surface-500 hover:text-red-500"
            }
          >
            <Trash2 className="h-4 w-4 ml-1" />
            {confirmDelete ? "אישור מחיקה" : "מחיקה"}
          </Button>

          <Button
            onClick={() => handleSave(false)}
            disabled={saving || !hasChanges}
            size="sm"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <>
                <Check className="h-4 w-4 ml-1" />
                נשמר!
              </>
            ) : (
              <>
                <Save className="h-4 w-4 ml-1" />
                שמור
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Versions panel */}
      {showVersions && versions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">היסטוריית גרסאות</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-lg border border-surface-200 px-3 py-2 dark:border-surface-700"
                >
                  <div>
                    <span className="text-sm font-medium">גרסה {v.version}</span>
                    {v.change_summary && (
                      <span className="text-xs text-surface-500 mr-2">
                        - {v.change_summary}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-surface-400">
                      {new Date(v.created_at).toLocaleDateString("he-IL")}
                    </span>
                    <Button
                      onClick={() => restoreVersion(v.id)}
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                    >
                      שחזר
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Editor */}
      <MarkdownEditor
        value={content}
        onChange={setContent}
        placeholder="כתוב את ה-PRD שלך כאן..."
        minHeight="500px"
      />

      {/* Unsaved changes warning */}
      {hasChanges && !autoSaveEnabled && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
          <div className="flex items-center gap-3 rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-2 shadow-lg dark:border-yellow-700 dark:bg-yellow-950">
            <span className="text-sm text-yellow-700 dark:text-yellow-300">
              יש שינויים שלא נשמרו
            </span>
            <Button onClick={() => handleSave(false)} size="sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "שמור עכשיו"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
