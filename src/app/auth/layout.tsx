"use client";

import React, { useEffect } from "react";
import "@/lib/i18n";
import { Sparkles } from "lucide-react";
import { useAppStore } from "@/store/app-store";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 dark:from-surface-950 dark:via-surface-900 dark:to-surface-950">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-900/20" />
        <div className="absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-accent-200/30 blur-3xl dark:bg-accent-900/20" />
      </div>

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-600 shadow-lg shadow-primary-500/25">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <h1 className="bg-gradient-to-l from-primary-600 to-accent-600 bg-clip-text text-2xl font-bold text-transparent">
            Code Spring
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400">
            עוזר פיתוח חכם בעברית
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-surface-200 bg-white/80 p-8 shadow-xl backdrop-blur-sm dark:border-surface-700 dark:bg-surface-800/80">
          {children}
        </div>
      </div>
    </div>
  );
}
