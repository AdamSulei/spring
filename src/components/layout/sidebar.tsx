"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  KanbanSquare,
  Layers,
  Network,
  FileText,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useTranslation } from "react-i18next";

const navItems = [
  { href: "/", icon: LayoutDashboard, labelKey: "nav.dashboard" },
  { href: "/kanban", icon: KanbanSquare, labelKey: "nav.kanban" },
  { href: "/features", icon: Layers, labelKey: "nav.features" },
  { href: "/mindmap", icon: Network, labelKey: "nav.mindmap" },
  { href: "/prds", icon: FileText, labelKey: "nav.prds" },
  { href: "/security", icon: ShieldCheck, labelKey: "nav.security" },
  { href: "/settings", icon: Settings, labelKey: "nav.settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useAppStore();
  const { t } = useTranslation("common");

  // Close sidebar on route change for mobile
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [pathname, setSidebarOpen]);

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          // Base styles
          "shrink-0 border-l border-surface-200 bg-white transition-all duration-300 overflow-hidden",
          "dark:border-surface-700 dark:bg-surface-900",
          // Desktop: sticky sidebar
          "md:sticky md:top-0 md:h-screen",
          sidebarOpen ? "md:w-[260px]" : "md:w-16",
          // Mobile: fixed overlay drawer
          "fixed top-0 right-0 h-full z-50 md:relative md:z-auto",
          sidebarOpen ? "w-[280px]" : "w-0 md:w-16"
        )}
      >
        {/* Logo Area */}
        <div className="flex h-14 items-center justify-between border-b border-surface-200 px-4 dark:border-surface-700">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-accent-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-l from-primary-600 to-accent-600 bg-clip-text text-transparent whitespace-nowrap">
                Code Spring
              </span>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-surface-100 dark:hover:bg-surface-800 shrink-0"
          >
            {/* Show X on mobile when open, chevrons on desktop */}
            <span className="md:hidden">
              {sidebarOpen && <X className="h-4 w-4 text-surface-500" />}
            </span>
            <span className="hidden md:block">
              {sidebarOpen ? (
                <ChevronRight className="h-4 w-4 text-surface-500" />
              ) : (
                <ChevronLeft className="h-4 w-4 text-surface-500" />
              )}
            </span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 p-3">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300"
                    : "text-surface-600 hover:bg-surface-50 hover:text-surface-900 dark:text-surface-400 dark:hover:bg-surface-800 dark:hover:text-surface-200",
                  !sidebarOpen && "md:justify-center md:px-0"
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {sidebarOpen && <span>{t(item.labelKey)}</span>}
                {/* Always show label on mobile when sidebar is open */}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        {sidebarOpen && (
          <div className="absolute bottom-4 right-4 left-4">
            <div className="rounded-lg bg-gradient-to-l from-primary-50 to-accent-50 p-3 dark:from-primary-950 dark:to-accent-950">
              <p className="text-xs text-surface-500 dark:text-surface-400">
                {t("appTagline")}
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
