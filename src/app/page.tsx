"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  KanbanSquare,
  Layers,
  Network,
  FileText,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useProjectContext } from "@/components/project-provider";
import type { TaskStatus, Priority } from "@/types";

const quickLinks = [
  {
    href: "/kanban",
    title: "לוח משימות",
    description: "נהל משימות בתצוגת קנבן",
    icon: KanbanSquare,
    color: "from-primary-500 to-primary-600",
  },
  {
    href: "/features",
    title: "פיצ׳רים",
    description: "צפה ונהל את פיצ׳רי הפרויקט",
    icon: Layers,
    color: "from-accent-500 to-accent-600",
  },
  {
    href: "/mindmap",
    title: "מיינדמפ",
    description: "מפת החשיבה של הפרויקט",
    icon: Network,
    color: "from-emerald-500 to-emerald-600",
  },
  {
    href: "/prds",
    title: "מסמכי PRD",
    description: "מסמכי דרישות מוצר",
    icon: FileText,
    color: "from-orange-500 to-orange-600",
  },
];

const statusColors: Record<TaskStatus, "secondary" | "warning" | "outline" | "success"> = {
  todo: "secondary",
  in_progress: "warning",
  on_hold: "outline",
  done: "success",
};

const statusLabels: Record<TaskStatus, string> = {
  todo: "לביצוע",
  in_progress: "בתהליך",
  on_hold: "ממתין",
  done: "הושלם",
};

const priorityColors: Record<Priority, "secondary" | "default" | "warning" | "error"> = {
  low: "secondary",
  medium: "default",
  high: "warning",
  urgent: "error",
};

const priorityLabels: Record<Priority, string> = {
  low: "נמוכה",
  medium: "בינונית",
  high: "גבוהה",
  urgent: "דחופה",
};

interface DashboardStats {
  openTasks: number;
  inProgress: number;
  completed: number;
  features: number;
  totalPrds: number;
  approvedPrds: number;
}

interface RecentTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
}

export default function DashboardPage() {
  const { t } = useTranslation("common");
  const { project } = useProjectContext();
  const [stats, setStats] = useState<DashboardStats>({
    openTasks: 0,
    inProgress: 0,
    completed: 0,
    features: 0,
    totalPrds: 0,
    approvedPrds: 0,
  });
  const [recentTasks, setRecentTasks] = useState<RecentTask[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!project) return;
    setLoading(true);
    try {
      // Fetch tasks, features, and PRDs in parallel
      const [tasksRes, featuresRes, prdsRes] = await Promise.all([
        fetch(`/api/tasks?projectId=${project.id}&pageSize=100`),
        fetch(`/api/features?projectId=${project.id}&pageSize=100`),
        fetch(`/api/prds?projectId=${project.id}&pageSize=100`),
      ]);

      const tasksJson = await tasksRes.json();
      const featuresJson = await featuresRes.json();
      const prdsJson = await prdsRes.json();

      const tasks = tasksJson.data?.data || tasksJson.data || [];
      const features = featuresJson.data?.data || featuresJson.data || [];
      const prds = prdsJson.data?.data || prdsJson.data || [];

      // Calculate stats
      const openCount = tasks.filter(
        (t: Record<string, unknown>) => t.status === "todo"
      ).length;
      const inProgressCount = tasks.filter(
        (t: Record<string, unknown>) => t.status === "in_progress"
      ).length;
      const completedCount = tasks.filter(
        (t: Record<string, unknown>) => t.status === "done"
      ).length;

      const approvedPrdsCount = prds.filter(
        (p: Record<string, unknown>) => p.status === "approved"
      ).length;

      setStats({
        openTasks: openCount,
        inProgress: inProgressCount,
        completed: completedCount,
        features: features.length,
        totalPrds: prds.length,
        approvedPrds: approvedPrdsCount,
      });

      // Recent tasks (latest 5)
      const sorted = [...tasks]
        .sort(
          (a: Record<string, unknown>, b: Record<string, unknown>) =>
            new Date(b.updated_at as string).getTime() -
            new Date(a.updated_at as string).getTime()
        )
        .slice(0, 5);

      setRecentTasks(
        sorted.map((t: Record<string, unknown>) => ({
          id: t.id as string,
          title: t.title as string,
          status: (t.status as TaskStatus) || "todo",
          priority: (t.priority as Priority) || "medium",
        }))
      );
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
    } finally {
      setLoading(false);
    }
  }, [project]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const statCards = [
    {
      title: "משימות פתוחות",
      value: stats.openTasks.toString(),
      icon: Clock,
      color: "text-primary-600",
      bg: "bg-primary-50 dark:bg-primary-950",
    },
    {
      title: "בתהליך",
      value: stats.inProgress.toString(),
      icon: AlertCircle,
      color: "text-warning",
      bg: "bg-yellow-50 dark:bg-yellow-950",
    },
    {
      title: "הושלמו",
      value: stats.completed.toString(),
      icon: CheckCircle2,
      color: "text-success",
      bg: "bg-green-50 dark:bg-green-950",
    },
    {
      title: "פיצ׳רים",
      value: stats.features.toString(),
      icon: Layers,
      color: "text-accent-600",
      bg: "bg-accent-50 dark:bg-accent-950",
    },
    {
      title: "מסמכי PRD",
      value: stats.totalPrds.toString(),
      icon: FileText,
      color: "text-orange-600",
      bg: "bg-orange-50 dark:bg-orange-950",
    },
    {
      title: "PRD מאושרים",
      value: stats.approvedPrds.toString(),
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-primary-600 via-primary-500 to-accent-600 p-5 md:p-8 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <Sparkles className="h-6 w-6 md:h-8 md:w-8" />
            <h1 className="text-xl md:text-3xl font-bold">{t("welcome.title")}</h1>
          </div>
          <p className="text-sm md:text-lg text-white/80 max-w-xl">
            {project
              ? `פרויקט: ${project.name}`
              : t("welcome.subtitle")}
          </p>
        </div>
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full bg-white/5 -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-1/3 w-48 h-48 rounded-full bg-white/5" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => (
          <Card key={stat.title} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-surface-500">{stat.title}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                </div>
                <div className={`rounded-xl p-3 ${stat.bg}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Links */}
      <div>
        <h2 className="text-xl font-semibold mb-4">גישה מהירה</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="group cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5">
                <CardContent className="p-6">
                  <div
                    className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br ${link.color} p-3 mb-4`}
                  >
                    <link.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="font-semibold text-foreground group-hover:text-primary-600 transition-colors">
                    {link.title}
                  </h3>
                  <p className="text-sm text-surface-500 mt-1">
                    {link.description}
                  </p>
                  <ArrowLeft className="h-4 w-4 text-surface-400 mt-3 group-hover:text-primary-500 group-hover:-translate-x-1 transition-all" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Tasks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">משימות אחרונות</h2>
          <Button variant="ghost" asChild>
            <Link href="/kanban">
              צפה בהכל
              <ArrowLeft className="h-4 w-4 mr-1" />
            </Link>
          </Button>
        </div>
        <Card>
          <CardContent className="p-0">
            {recentTasks.length === 0 ? (
              <div className="p-8 text-center text-sm text-surface-500">
                אין משימות עדיין. עבור ללוח המשימות כדי ליצור משימה ראשונה.
              </div>
            ) : (
              <div className="divide-y divide-surface-100 dark:divide-surface-700">
                {recentTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors"
                  >
                    <span className="text-sm font-medium">{task.title}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant={priorityColors[task.priority]}>
                        {priorityLabels[task.priority]}
                      </Badge>
                      <Badge variant={statusColors[task.status]}>
                        {statusLabels[task.status]}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
