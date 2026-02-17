"use client";

import React, { createContext, useContext, useState } from "react";
import { useProject } from "@/hooks/use-project";
import { usePathname } from "next/navigation";
import { Loader2, Plus, Sparkles, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Project } from "@/types";

interface ProjectContextType {
  project: Project | null;
  projects: Project[];
  loading: boolean;
  setCurrentProject: (project: Project) => void;
  createProject: (name: string, description?: string) => Promise<Project>;
  refreshProjects: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType>({
  project: null,
  projects: [],
  loading: true,
  setCurrentProject: () => {},
  createProject: async () => {
    throw new Error("Not initialized");
  },
  refreshProjects: async () => {},
});

export const useProjectContext = () => useContext(ProjectContext);

interface ProjectProviderProps {
  children: React.ReactNode;
}

export function ProjectProvider({ children }: ProjectProviderProps) {
  const projectData = useProject();
  const pathname = usePathname();

  // While loading, show spinner
  if (projectData.loading) {
    return (
      <ProjectContext.Provider value={projectData}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
          <p className="text-sm text-surface-500">טוען פרויקטים...</p>
        </div>
      </ProjectContext.Provider>
    );
  }

  // If no projects exist, show create project ONLY on the main dashboard
  // For other routes (sidebar links), still render children but with project=null
  if (projectData.projects.length === 0) {
    const isDashboard = pathname === "/" || pathname === "";

    if (isDashboard) {
      return (
        <ProjectContext.Provider value={projectData}>
          <CreateFirstProject onCreate={projectData.createProject} />
        </ProjectContext.Provider>
      );
    }

    // For non-dashboard routes, still provide context so pages can show "no project" state
    return (
      <ProjectContext.Provider value={projectData}>
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-100 dark:bg-surface-800">
            <FolderOpen className="h-8 w-8 text-surface-400" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            אין פרויקט פעיל
          </h2>
          <p className="text-center text-sm text-surface-500 dark:text-surface-400">
            יש ליצור פרויקט ראשון לפני שניתן להשתמש בעמוד זה
          </p>
          <Button
            variant="default"
            onClick={() => {
              window.location.href = "/";
            }}
          >
            <Plus className="ml-2 h-4 w-4" />
            צור פרויקט
          </Button>
        </div>
      </ProjectContext.Provider>
    );
  }

  return (
    <ProjectContext.Provider value={projectData}>
      {children}
    </ProjectContext.Provider>
  );
}

function CreateFirstProject({
  onCreate,
}: {
  onCreate: (name: string, description?: string) => Promise<Project>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onCreate(name.trim(), description.trim() || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה ביצירת הפרויקט");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-accent-600 shadow-lg">
          <Sparkles className="h-8 w-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          ברוך הבא ל-Code Spring!
        </h2>
        <p className="text-center text-sm text-surface-500 dark:text-surface-400">
          צור את הפרויקט הראשון שלך כדי להתחיל
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="w-full max-w-md space-y-4 rounded-xl border border-surface-200 bg-white p-6 shadow-lg dark:border-surface-700 dark:bg-surface-800"
      >
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-400">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            <FolderOpen className="mb-0.5 ml-1 inline h-4 w-4" />
            שם הפרויקט
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="לדוגמה: האפליקציה שלי"
            required
            className="h-10 w-full rounded-lg border border-surface-200 bg-surface-50 px-4 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            תיאור (אופציונלי)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="מה הפרויקט הזה עושה?"
            className="min-h-[80px] w-full resize-none rounded-lg border border-surface-200 bg-surface-50 px-4 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-800 dark:text-surface-200"
          />
        </div>

        <Button
          type="submit"
          disabled={loading || !name.trim()}
          className="h-10 w-full"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Plus className="ml-2 h-4 w-4" />
              צור פרויקט
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
