"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  User,
  Moon,
  Sun,
  LogOut,
  Settings,
  ChevronDown,
  FileText,
  CheckSquare,
  Layers,
  Loader2,
  Menu,
} from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { useAuth } from "@/hooks/use-auth";
import { useProjectContext } from "@/components/project-provider";
import { Button } from "@/components/ui/button";
import { NotificationDropdown } from "@/components/layout/notification-dropdown";
import { cn } from "@/lib/utils";

interface SearchResults {
  tasks: { id: string; title: string; status: string; priority: string }[];
  features: { id: string; title: string; status: string; priority: string }[];
  prds: { id: string; name: string; status: string; prd_type: string }[];
}

export function Header() {
  const { theme, toggleTheme, setSidebarOpen, sidebarOpen } = useAppStore();
  const { user, signOut, loading } = useAuth();
  const { project } = useProjectContext();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  const performSearch = useCallback(
    async (query: string) => {
      if (!project || query.length < 2) {
        setSearchResults(null);
        setSearchOpen(false);
        return;
      }
      setSearchLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&projectId=${project.id}`
        );
        const json = await res.json();
        if (json.data) {
          setSearchResults(json.data);
          const r = json.data as SearchResults;
          setSearchOpen(
            r.tasks.length > 0 || r.features.length > 0 || r.prds.length > 0
          );
        }
      } catch {
        // ignore
      } finally {
        setSearchLoading(false);
      }
    },
    [project]
  );

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (value.length < 2) {
      setSearchResults(null);
      setSearchOpen(false);
      return;
    }
    searchTimerRef.current = setTimeout(() => performSearch(value), 300);
  };

  const navigateTo = (path: string) => {
    setSearchQuery("");
    setSearchOpen(false);
    setSearchResults(null);
    router.push(path);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push("/auth/login");
      router.refresh();
    } catch {
      // Error handled silently
    }
  };

  // Display name from user metadata or email
  const displayName =
    user?.user_metadata?.display_name ||
    user?.email?.split("@")[0] ||
    "";
  const userEmail = user?.email || "";
  const avatarLetter = displayName.charAt(0).toUpperCase() || "U";

  const totalResults = searchResults
    ? searchResults.tasks.length +
      searchResults.features.length +
      searchResults.prds.length
    : 0;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-surface-200 bg-white/90 backdrop-blur-sm px-3 md:px-6 dark:border-surface-700 dark:bg-surface-900/90">
      {/* Mobile Menu Button + Search */}
      <div className="flex items-center gap-2 flex-1 max-w-md">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 md:hidden shrink-0"
        >
          <Menu className="h-5 w-5 text-surface-600 dark:text-surface-400" />
        </button>
      <div className="flex-1" ref={searchRef}>
        <div className="relative w-full">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
          {searchLoading && (
            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400 animate-spin" />
          )}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => {
              if (totalResults > 0) setSearchOpen(true);
            }}
            placeholder="חיפוש משימות, פיצ׳רים, מסמכים..."
            className="w-full h-9 rounded-lg border border-surface-200 bg-surface-50 pr-10 pl-10 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          />

          {/* Search Results Dropdown */}
          {searchOpen && searchResults && (
            <div className="absolute z-50 top-full mt-1 right-0 left-0 rounded-lg border border-surface-200 bg-white shadow-lg dark:border-surface-700 dark:bg-surface-800 max-h-80 overflow-y-auto">
              {/* Tasks */}
              {searchResults.tasks.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider">
                    משימות
                  </div>
                  {searchResults.tasks.map((task) => (
                    <button
                      key={task.id}
                      onClick={() => navigateTo("/kanban")}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 text-right"
                    >
                      <CheckSquare className="h-4 w-4 text-primary-500 flex-shrink-0" />
                      <span className="truncate">{task.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Features */}
              {searchResults.features.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider border-t border-surface-100 dark:border-surface-700">
                    פיצ׳רים
                  </div>
                  {searchResults.features.map((feature) => (
                    <button
                      key={feature.id}
                      onClick={() => navigateTo("/features")}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 text-right"
                    >
                      <Layers className="h-4 w-4 text-accent-500 flex-shrink-0" />
                      <span className="truncate">{feature.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* PRDs */}
              {searchResults.prds.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider border-t border-surface-100 dark:border-surface-700">
                    מסמכי PRD
                  </div>
                  {searchResults.prds.map((prd) => (
                    <button
                      key={prd.id}
                      onClick={() => navigateTo(`/prds/${prd.id}`)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 text-right"
                    >
                      <FileText className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span className="truncate">{prd.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {totalResults === 0 && searchQuery.length >= 2 && (
                <div className="px-4 py-6 text-center text-sm text-surface-400">
                  לא נמצאו תוצאות
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        <NotificationDropdown />

        {/* User Menu */}
        {!loading && user ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-surface-100 dark:hover:bg-surface-800"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-accent-600 text-xs font-bold text-white">
                {avatarLetter}
              </div>
              <span className="hidden text-sm font-medium text-foreground sm:block">
                {displayName}
              </span>
              <ChevronDown
                className={cn(
                  "hidden h-3.5 w-3.5 text-surface-400 transition-transform sm:block",
                  dropdownOpen && "rotate-180"
                )}
              />
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute left-0 top-full mt-1 w-56 rounded-lg border border-surface-200 bg-white py-1 shadow-lg dark:border-surface-700 dark:bg-surface-800 animate-fade-in">
                {/* User Info */}
                <div className="border-b border-surface-200 px-4 py-3 dark:border-surface-700">
                  <p className="text-sm font-medium text-foreground">
                    {displayName}
                  </p>
                  <p className="text-xs text-surface-500 dark:text-surface-400" dir="ltr">
                    {userEmail}
                  </p>
                </div>

                {/* Menu Items */}
                <div className="py-1">
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      router.push("/settings");
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-surface-700 hover:bg-surface-50 dark:text-surface-300 dark:hover:bg-surface-700"
                  >
                    <Settings className="h-4 w-4" />
                    הגדרות
                  </button>
                </div>

                {/* Logout */}
                <div className="border-t border-surface-200 py-1 dark:border-surface-700">
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    התנתק
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Button variant="ghost" size="icon">
            <User className="h-4 w-4" />
          </Button>
        )}
      </div>
    </header>
  );
}
