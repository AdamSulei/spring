"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import "@/lib/i18n";
import { AppShell } from "@/components/layout/app-shell";
import { ToastContainer } from "@/components/ui/toast";
import { useAppStore } from "@/store/app-store";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const theme = useAppStore((s) => s.theme);
  const initFromStorage = useAppStore((s) => s.initFromStorage);
  const pathname = usePathname();

  // Initialize theme & sidebar state from localStorage on first render
  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  // Sync dark class with theme state on mount and changes
  useEffect(() => {
    if (theme === "system") {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      document.documentElement.classList.toggle("dark", prefersDark);

      // Listen for system theme changes
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = (e: MediaQueryListEvent) => {
        document.documentElement.classList.toggle("dark", e.matches);
      };
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    } else {
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
  }, [theme]);

  // Auth pages should NOT be wrapped in the app shell (sidebar + header)
  const isAuthPage = pathname?.startsWith("/auth");

  if (isAuthPage) {
    return (
      <>
        {children}
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <AppShell>{children}</AppShell>
      <ToastContainer />
    </>
  );
}
