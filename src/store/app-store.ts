import { create } from "zustand";

type ThemeMode = "light" | "dark" | "system";

const THEME_KEY = "codespring-theme";
const SIDEBAR_KEY = "codespring-sidebar";

interface AppState {
  sidebarOpen: boolean;
  theme: ThemeMode;
  initialized: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  initFromStorage: () => void;
}

function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  if (theme === "system") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", prefersDark);
  } else {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }
}

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  return (localStorage.getItem(THEME_KEY) as ThemeMode) || "system";
}

function getStoredSidebar(): boolean {
  if (typeof window === "undefined") return true;
  const stored = localStorage.getItem(SIDEBAR_KEY);
  return stored === null ? true : stored === "true";
}

export const useAppStore = create<AppState>((set, get) => ({
  sidebarOpen: true,
  theme: "system",
  initialized: false,
  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarOpen;
      if (typeof window !== "undefined") localStorage.setItem(SIDEBAR_KEY, String(next));
      return { sidebarOpen: next };
    }),
  setSidebarOpen: (open) => {
    if (typeof window !== "undefined") localStorage.setItem(SIDEBAR_KEY, String(open));
    set({ sidebarOpen: open });
  },
  setTheme: (theme) => {
    if (typeof window !== "undefined") localStorage.setItem(THEME_KEY, theme);
    set({ theme });
    applyTheme(theme);
  },
  toggleTheme: () => {
    const current = get().theme;
    const newTheme: ThemeMode = current === "dark" ? "light" : "dark";
    if (typeof window !== "undefined") localStorage.setItem(THEME_KEY, newTheme);
    set({ theme: newTheme });
    applyTheme(newTheme);
  },
  initFromStorage: () => {
    if (get().initialized) return;
    const theme = getStoredTheme();
    const sidebarOpen = getStoredSidebar();
    set({ theme, sidebarOpen, initialized: true });
    applyTheme(theme);
  },
}));
