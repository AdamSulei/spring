"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Search,
  Eye,
  Clock,
  CheckCircle2,
  Archive,
  Loader2,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";
import { useProjectContext } from "@/components/project-provider";
import { PrdDialog } from "@/components/prds/prd-dialog";
import { showToast } from "@/store/notification-store";
import type { PrdType, PrdStatus } from "@/types";

interface PrdRow {
  id: string;
  name: string;
  prd_type: PrdType;
  status: PrdStatus;
  content: string;
  version: number;
  feature_id: string | null;
  features: { id: string; title: string } | null;
  updated_at: string;
}

const typeColors: Record<PrdType, string> = {
  frontend: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  backend: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  database: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  general: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
};

const typeLabels: Record<PrdType, string> = {
  frontend: "Frontend",
  backend: "Backend",
  database: "Database",
  general: "כללי",
};

const statusConfig: Record<
  PrdStatus,
  { label: string; icon: typeof Clock; variant: "secondary" | "warning" | "success" | "outline" }
> = {
  draft: { label: "טיוטה", icon: Clock, variant: "secondary" },
  review: { label: "בסקירה", icon: Eye, variant: "warning" },
  approved: { label: "מאושר", icon: CheckCircle2, variant: "success" },
  archived: { label: "בארכיון", icon: Archive, variant: "outline" },
};

export default function PrdsPage() {
  const { t } = useTranslation("prd");
  const router = useRouter();
  const { project } = useProjectContext();
  const [prds, setPrds] = useState<PrdRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrd, setEditingPrd] = useState<PrdRow | null>(null);

  const fetchPrds = useCallback(async () => {
    if (!project) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/prds?projectId=${project.id}&pageSize=100`
      );
      const json = await res.json();
      const list = json.data?.data || json.data || [];
      setPrds(list);
    } catch (err) {
      console.error("Failed to fetch PRDs:", err);
    } finally {
      setLoading(false);
    }
  }, [project]);

  useEffect(() => {
    fetchPrds();
  }, [fetchPrds]);

  const handleCreatePrd = () => {
    setEditingPrd(null);
    setDialogOpen(true);
  };

  const handleSavePrd = async (data: {
    name: string;
    prdType: PrdType;
    content: string;
    status: PrdStatus;
    featureId?: string | null;
  }) => {
    if (!project) return;

    try {
      if (editingPrd) {
        const res = await fetch(`/api/prds/${editingPrd.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (json.data) {
          setPrds((prev) =>
            prev.map((p) => (p.id === editingPrd.id ? json.data : p))
          );
          showToast("success", "PRD עודכן בהצלחה");
        }
      } else {
            const res = await fetch("/api/prds", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  projectId: project.id,
                  name: data.name,
                  prdType: data.prdType,
                  content: data.content,
                  status: data.status,
                  featureId: data.featureId || null,
                }),
              });
        const json = await res.json();
        if (json.data) {
          setPrds((prev) => [json.data, ...prev]);
          showToast("success", "PRD נוצר בהצלחה");
        }
      }
    } catch (err) {
      console.error("Failed to save PRD:", err);
      showToast("error", "שגיאה בשמירת PRD");
    }
    setDialogOpen(false);
  };

  const handleDeletePrd = async (prdId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("האם אתה בטוח שברצונך למחוק מסמך PRD זה?")) return;
    try {
      const res = await fetch(`/api/prds/${prdId}`, { method: "DELETE" });
      if (res.ok) {
        setPrds((prev) => prev.filter((p) => p.id !== prdId));
        showToast("success", "PRD נמחק בהצלחה");
      }
    } catch (err) {
      console.error("Failed to delete PRD:", err);
      showToast("error", "שגיאה במחיקת PRD");
    }
  };

  const filteredPrds = prds.filter(
    (p) =>
      p.name.includes(searchQuery) ||
      (p.features?.title || "").includes(searchQuery)
  );

  // Group by feature
  const groupedByFeature = filteredPrds.reduce<Record<string, PrdRow[]>>(
    (acc, prd) => {
      const featureName = prd.features?.title || "ללא פיצ׳ר";
      if (!acc[featureName]) acc[featureName] = [];
      acc[featureName].push(prd);
      return acc;
    },
    {}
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
            {prds.length} מסמכים סה&quot;כ
          </p>
        </div>
        <Button size="sm" onClick={handleCreatePrd}>
          <Plus className="h-4 w-4 ml-2" />
          {t("newPrd")}
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="חיפוש מסמכי PRD..."
          className="w-full h-9 rounded-lg border border-surface-200 bg-surface-50 pr-10 pl-4 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          dir="rtl"
        />
      </div>

      {/* Empty State */}
      {filteredPrds.length === 0 && !searchQuery && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-100 dark:bg-surface-800">
            <FileText className="h-8 w-8 text-surface-400" />
          </div>
          <h3 className="text-lg font-semibold">עדיין אין מסמכי PRD</h3>
          <p className="text-sm text-surface-500 text-center max-w-sm">
            צור את מסמך ה-PRD הראשון כדי לתעד את דרישות הפרויקט
          </p>
          <Button onClick={handleCreatePrd}>
            <Plus className="h-4 w-4 ml-2" />
            צור PRD
          </Button>
        </div>
      )}

      {/* PRDs grouped by feature */}
      {Object.entries(groupedByFeature).map(([feature, featurePrds]) => (
        <div key={feature}>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary-500" />
            {feature}
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {featurePrds.map((prd) => {
              const status = statusConfig[prd.status];
              return (
                <Card
                  key={prd.id}
                  className="group cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5"
                  onClick={() => router.push(`/prds/${prd.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${typeColors[prd.prd_type]}`}
                      >
                        {typeLabels[prd.prd_type]}
                      </span>
                      <Badge variant={status.variant}>
                        <status.icon className="h-3 w-3 ml-1" />
                        {status.label}
                      </Badge>
                    </div>
                    <h3 className="font-medium text-sm mb-2 group-hover:text-primary-600 transition-colors">
                      {prd.name}
                    </h3>
                    <div className="flex items-center justify-between text-xs text-surface-400">
                      <span>גרסה {prd.version}</span>
                      <div className="flex items-center gap-2">
                        <span>
                          {new Date(prd.updated_at).toLocaleDateString("he-IL")}
                        </span>
                        <button
                          onClick={(e) => handleDeletePrd(prd.id, e)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-red-500 rounded"
                          title="מחיקת PRD"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}

      {/* PRD Dialog */}
      <PrdDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        prd={editingPrd}
        onSave={handleSavePrd}
      />
    </div>
  );
}
