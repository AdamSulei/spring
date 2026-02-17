"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  UserCheck,
  UserPlus,
  FolderKanban,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";

interface AuthStats {
  users: {
    total: number;
    confirmed: number;
    recentSignups: number;
    confirmationRate: number;
  };
  projects: {
    total: number;
    totalMembers: number;
    avgMembersPerProject: number;
  };
  security: {
    score: number;
    checklist: {
      id: string;
      name: string;
      enabled: boolean;
      description: string;
    }[];
    enabledCount: number;
    totalCount: number;
  };
  currentUser: {
    adminProjectsCount: number;
    userId: string;
    email: string;
  };
}

export default function SecurityPage() {
  const { t } = useTranslation("common");
  const [stats, setStats] = useState<AuthStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth-stats");
      const json = await res.json();
      if (res.ok) {
        setStats(json.data);
      } else {
        setError(json.error || "שגיאה בטעינת נתונים");
      }
    } catch {
      setError("שגיאה בחיבור לשרת");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
        <ShieldAlert className="h-12 w-12 text-red-400" />
        <p className="text-surface-500">{error}</p>
        <Button onClick={fetchStats} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 ml-2" />
          נסה שוב
        </Button>
      </div>
    );
  }

  if (!stats) return null;

  const scoreColor =
    stats.security.score >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : stats.security.score >= 60
      ? "text-amber-600 dark:text-amber-400"
      : "text-red-600 dark:text-red-400";

  const scoreBg =
    stats.security.score >= 80
      ? "from-emerald-500 to-emerald-600"
      : stats.security.score >= 60
      ? "from-amber-500 to-amber-600"
      : "from-red-500 to-red-600";

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary-500" />
          דשבורד אבטחה
        </h1>
        <p className="text-sm text-surface-500 mt-1">
          סטטיסטיקות אימות, משתמשים ומצב אבטחת המערכת
        </p>
      </div>

      {/* Security Score Banner */}
      <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-l ${scoreBg} p-6 text-white`}>
        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex flex-col items-center">
            <span className="text-5xl font-bold">{stats.security.score}%</span>
            <span className="text-sm text-white/80 mt-1">ציון אבטחה</span>
          </div>
          <div className="flex-1 text-center sm:text-right">
            <h2 className="text-lg font-semibold">
              {stats.security.score >= 80
                ? "מצב אבטחה טוב"
                : stats.security.score >= 60
                ? "מצב אבטחה בינוני - יש מה לשפר"
                : "נדרש שיפור דחוף באבטחה"}
            </h2>
            <p className="text-sm text-white/70 mt-1">
              {stats.security.enabledCount} מתוך {stats.security.totalCount} מנגנוני
              אבטחה פעילים
            </p>
          </div>
        </div>
        <div className="absolute top-0 left-0 w-40 h-40 rounded-full bg-white/5 -translate-x-1/2 -translate-y-1/2" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-surface-500">סה״כ משתמשים</p>
                <p className="text-3xl font-bold mt-1">{stats.users.total}</p>
              </div>
              <div className="rounded-xl p-3 bg-blue-50 dark:bg-blue-950">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-surface-500">משתמשים מאומתים</p>
                <p className="text-3xl font-bold mt-1">{stats.users.confirmed}</p>
                <p className="text-xs text-surface-400 mt-0.5">
                  {stats.users.confirmationRate}% שיעור אימות
                </p>
              </div>
              <div className="rounded-xl p-3 bg-emerald-50 dark:bg-emerald-950">
                <UserCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-surface-500">הרשמות חדשות (7 ימים)</p>
                <p className="text-3xl font-bold mt-1">
                  {stats.users.recentSignups}
                </p>
              </div>
              <div className="rounded-xl p-3 bg-purple-50 dark:bg-purple-950">
                <UserPlus className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-surface-500">פרויקטים פעילים</p>
                <p className="text-3xl font-bold mt-1">{stats.projects.total}</p>
                <p className="text-xs text-surface-400 mt-0.5">
                  {stats.projects.totalMembers} חברים סה״כ
                </p>
              </div>
              <div className="rounded-xl p-3 bg-orange-50 dark:bg-orange-950">
                <FolderKanban className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Checklist */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-primary-500" />
            רשימת בדיקות אבטחה
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.security.checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 dark:border-surface-700 dark:bg-surface-800"
              >
                <div className="flex items-center gap-3">
                  {item.enabled ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-400 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-surface-500">{item.description}</p>
                  </div>
                </div>
                <Badge variant={item.enabled ? "success" : "error"}>
                  {item.enabled ? "פעיל" : "כבוי"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rate Limit Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            הגדרות הגבלת קצב (Rate Limiting)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg bg-surface-50 p-4 dark:bg-surface-800">
              <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
                אימות (Auth)
              </p>
              <p className="text-lg font-bold mt-1">10 בקשות</p>
              <p className="text-xs text-surface-400">לכל 15 דקות</p>
            </div>
            <div className="rounded-lg bg-surface-50 p-4 dark:bg-surface-800">
              <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
                API כללי
              </p>
              <p className="text-lg font-bold mt-1">60 בקשות</p>
              <p className="text-xs text-surface-400">לדקה</p>
            </div>
            <div className="rounded-lg bg-surface-50 p-4 dark:bg-surface-800">
              <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
                חיפוש
              </p>
              <p className="text-lg font-bold mt-1">20 בקשות</p>
              <p className="text-xs text-surface-400">לדקה</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Refresh */}
      <div className="flex justify-end">
        <Button onClick={fetchStats} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 ml-2" />
          רענן נתונים
        </Button>
      </div>
    </div>
  );
}
