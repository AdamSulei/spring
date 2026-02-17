"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  Layers,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Target,
  Loader2,
  FileText,
  KanbanSquare,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";
import { useProjectContext } from "@/components/project-provider";
import { FeatureDialog } from "@/components/features/feature-dialog";
import { showToast } from "@/store/notification-store";
import type { Feature, FeatureStatus, Priority } from "@/types";

const statusConfig: Record<
  FeatureStatus,
  { label: string; variant: "secondary" | "default" | "success" | "outline"; icon: typeof Clock }
> = {
  planning: { label: "תכנון", variant: "secondary", icon: Target },
  in_progress: { label: "בפיתוח", variant: "default", icon: Clock },
  completed: { label: "הושלם", variant: "success", icon: CheckCircle2 },
  archived: { label: "בארכיון", variant: "outline", icon: Layers },
};

const priorityLabels: Record<Priority, string> = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
  urgent: "דחופה",
};

interface FeatureCounts {
  tasks: number;
  doneTasks: number;
  prds: number;
}

export default function FeaturesPage() {
  const { t } = useTranslation("features");
  const { project } = useProjectContext();
  const [features, setFeatures] = useState<Feature[]>([]);
  const [featureCounts, setFeatureCounts] = useState<Record<string, FeatureCounts>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFeature, setEditingFeature] = useState<Feature | null>(null);

  const fetchFeatures = useCallback(async () => {
    if (!project) return;
    setLoading(true);
    try {
      const [featuresRes, tasksRes, prdsRes] = await Promise.all([
        fetch(`/api/features?projectId=${project.id}&pageSize=100`),
        fetch(`/api/tasks?projectId=${project.id}&pageSize=100`),
        fetch(`/api/prds?projectId=${project.id}&pageSize=100`),
      ]);

      const featuresJson = await featuresRes.json();
      const tasksJson = await tasksRes.json();
      const prdsJson = await prdsRes.json();

      const featureList = featuresJson.data?.data || featuresJson.data || [];
      const tasks = tasksJson.data?.data || tasksJson.data || [];
      const prds = prdsJson.data?.data || prdsJson.data || [];

      if (Array.isArray(featureList)) {
        setFeatures(featureList.map(mapFeatureFromApi));
      }

      // Calculate counts per feature
      const counts: Record<string, FeatureCounts> = {};
      for (const task of tasks) {
        const fid = task.feature_id;
        if (fid) {
          if (!counts[fid]) counts[fid] = { tasks: 0, doneTasks: 0, prds: 0 };
          counts[fid].tasks++;
          if (task.status === "done") counts[fid].doneTasks++;
        }
      }
      for (const prd of prds) {
        const fid = prd.feature_id;
        if (fid) {
          if (!counts[fid]) counts[fid] = { tasks: 0, doneTasks: 0, prds: 0 };
          counts[fid].prds++;
        }
      }
      setFeatureCounts(counts);
    } catch (err) {
      console.error("Failed to fetch features:", err);
    } finally {
      setLoading(false);
    }
  }, [project]);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  const handleCreateFeature = () => {
    setEditingFeature(null);
    setDialogOpen(true);
  };

  const handleSaveFeature = async (data: Partial<Feature>) => {
    if (!project) return;

    try {
      if (editingFeature) {
        const res = await fetch(`/api/features/${editingFeature.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (json.data) {
          setFeatures((prev) =>
            prev.map((f) =>
              f.id === editingFeature.id ? mapFeatureFromApi(json.data) : f
            )
          );
          showToast("success", "הפיצ׳ר עודכן בהצלחה");
        }
      } else {
        const res = await fetch("/api/features", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: project.id,
            title: data.title,
            description: data.description,
            status: data.status || "planning",
            priority: data.priority || "medium",
            tags: data.tags || [],
            estimatedEffort: data.estimatedEffort,
          }),
        });
        const json = await res.json();
        if (json.data) {
          setFeatures((prev) => [...prev, mapFeatureFromApi(json.data)]);
          showToast("success", "הפיצ׳ר נוצר בהצלחה");
        }
      }
    } catch (err) {
      console.error("Failed to save feature:", err);
      showToast("error", "שגיאה בשמירת הפיצ׳ר");
    }
    setDialogOpen(false);
  };

  const handleDeleteFeature = async (featureId: string) => {
    try {
      const res = await fetch(`/api/features/${featureId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeatures((prev) => prev.filter((f) => f.id !== featureId));
        setDialogOpen(false);
        showToast("success", "הפיצ׳ר נמחק בהצלחה");
      }
    } catch (err) {
      console.error("Failed to delete feature:", err);
      showToast("error", "שגיאה במחיקת הפיצ׳ר");
    }
  };

  const filteredFeatures = features.filter(
    (f) =>
      f.title.includes(searchQuery) ||
      (f.description || "").includes(searchQuery)
  );

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-surface-500 mt-1">
            {features.length} פיצ&apos;רים בפרויקט
          </p>
        </div>
        <Button size="sm" onClick={handleCreateFeature}>
          <Plus className="h-4 w-4 ml-2" />
          {t("newFeature")}
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="חיפוש פיצ׳רים..."
          className="w-full h-9 rounded-lg border border-surface-200 bg-surface-50 pr-10 pl-4 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          dir="rtl"
        />
      </div>

      {/* Empty State */}
      {filteredFeatures.length === 0 && !searchQuery && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-100 dark:bg-surface-800">
            <Layers className="h-8 w-8 text-surface-400" />
          </div>
          <h3 className="text-lg font-semibold">עדיין אין פיצ&apos;רים</h3>
          <p className="text-sm text-surface-500 text-center max-w-sm">
            צור את הפיצ&apos;ר הראשון כדי לנהל את התכונות של הפרויקט
          </p>
          <Button onClick={handleCreateFeature}>
            <Plus className="h-4 w-4 ml-2" />
            צור פיצ&apos;ר
          </Button>
        </div>
      )}

      {/* Feature Grid */}
      {filteredFeatures.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredFeatures.map((feature) => {
            const config = statusConfig[feature.status];
            return (
              <Card
                key={feature.id}
                className="group cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5"
                onClick={() => {
                  setEditingFeature(feature);
                  setDialogOpen(true);
                }}
              >
                <CardContent className="p-5">
                  {/* Status + Priority */}
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={config.variant}>
                      <config.icon className="h-3 w-3 ml-1" />
                      {config.label}
                    </Badge>
                    <Badge
                      variant={
                        feature.priority === "high"
                          ? "warning"
                          : feature.priority === "urgent"
                          ? "error"
                          : "secondary"
                      }
                    >
                      {priorityLabels[feature.priority]}
                    </Badge>
                  </div>

                  {/* Title + Description */}
                  <h3 className="font-semibold text-foreground mb-1.5 group-hover:text-primary-600 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-surface-500 dark:text-surface-400 line-clamp-2 mb-4">
                    {feature.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-surface-500">התקדמות</span>
                      <span className="text-xs font-medium">
                        {feature.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-primary-500 to-accent-500 transition-all"
                        style={{ width: `${feature.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Tags */}
                  {feature.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 mb-3">
                      {feature.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center rounded-md bg-surface-100 px-2 py-0.5 text-[10px] font-medium text-surface-600 dark:bg-surface-700 dark:text-surface-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Counts + Footer */}
                  <div className="flex items-center justify-between text-xs text-surface-400 pt-3 border-t border-surface-100 dark:border-surface-700">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1" title="משימות">
                        <KanbanSquare className="h-3 w-3" />
                        {featureCounts[feature.id]?.doneTasks || 0}/{featureCounts[feature.id]?.tasks || 0}
                      </span>
                      <span className="flex items-center gap-1" title="מסמכי PRD">
                        <FileText className="h-3 w-3" />
                        {featureCounts[feature.id]?.prds || 0}
                      </span>
                    </div>
                    <ArrowLeft className="h-3.5 w-3.5 group-hover:text-primary-500 group-hover:-translate-x-1 transition-all" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Feature Dialog */}
      <FeatureDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        feature={editingFeature}
        onSave={handleSaveFeature}
        onDelete={handleDeleteFeature}
      />
    </div>
  );
}

function mapFeatureFromApi(row: Record<string, unknown>): Feature {
  return {
    id: row.id as string,
    projectId: (row.project_id as string) || "",
    title: row.title as string,
    description: (row.description as string) || undefined,
    status: (row.status as FeatureStatus) || "planning",
    priority: (row.priority as Priority) || "medium",
    progress: (row.progress as number) || 0,
    tags: (row.tags as string[]) || [],
    estimatedEffort: (row.estimated_effort as string) || undefined,
    orderIndex: (row.order_index as number) || 0,
    createdBy: (row.created_by as string) || "",
    createdAt: (row.created_at as string) || "",
    updatedAt: (row.updated_at as string) || "",
  };
}
