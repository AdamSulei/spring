"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Project } from "@/types";

const PROJECT_STORAGE_KEY = "codespring-current-project-id";

interface UseProjectReturn {
  project: Project | null;
  projects: Project[];
  loading: boolean;
  error: string | null;
  setCurrentProject: (project: Project) => void;
  createProject: (name: string, description?: string) => Promise<Project>;
  refreshProjects: () => Promise<void>;
}

export function useProject(): UseProjectReturn {
  const [project, setProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Use getSession() first (reads from local cache, faster)
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setProjects([]);
        setProject(null);
        setLoading(false);
        return;
      }

      const userId = session.user.id;

      // Get projects where user is a member
      const { data: memberships, error: memberError } = await supabase
        .from("project_members")
        .select("project_id")
        .eq("user_id", userId);

      if (memberError) {
        // If RLS blocks this (no memberships yet), just show empty
        console.warn("Memberships query error:", memberError.message);
        setProjects([]);
        setProject(null);
        setLoading(false);
        return;
      }

      const projectIds = memberships?.map((m) => m.project_id) || [];

      if (projectIds.length === 0) {
        // Also check projects created by user (they might not have a project_members entry yet)
        const { data: ownProjects, error: ownError } = await supabase
          .from("projects")
          .select("*")
          .eq("created_by", userId)
          .order("created_at", { ascending: false });

        if (ownError) {
          console.warn("Own projects query error:", ownError.message);
          setProjects([]);
          setProject(null);
          setLoading(false);
          return;
        }

        if (ownProjects && ownProjects.length > 0) {
          const fetchedProjects = ownProjects.map(mapProject);
          setProjects(fetchedProjects);
          setProject(fetchedProjects[0]);
          if (typeof window !== "undefined") {
            localStorage.setItem(PROJECT_STORAGE_KEY, fetchedProjects[0].id);
          }
          setLoading(false);
          return;
        }

        setProjects([]);
        setProject(null);
        setLoading(false);
        return;
      }

      const { data: projectsList, error: projectsError } = await supabase
        .from("projects")
        .select("*")
        .in("id", projectIds)
        .order("created_at", { ascending: false });

      if (projectsError) {
        throw new Error(projectsError.message);
      }

      const fetchedProjects = (projectsList || []).map(mapProject);
      setProjects(fetchedProjects);

      // Restore last selected project from localStorage
      const savedId =
        typeof window !== "undefined"
          ? localStorage.getItem(PROJECT_STORAGE_KEY)
          : null;
      const savedProject = fetchedProjects.find((p) => p.id === savedId);

      if (savedProject) {
        setProject(savedProject);
      } else if (fetchedProjects.length > 0) {
        setProject(fetchedProjects[0]);
        if (typeof window !== "undefined") {
          localStorage.setItem(PROJECT_STORAGE_KEY, fetchedProjects[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה בטעינת פרויקטים");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  // Fetch on mount
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Re-fetch when auth state changes (user logs in/out)
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") {
        fetchProjects();
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase, fetchProjects]);

  const setCurrentProject = useCallback((proj: Project) => {
    setProject(proj);
    if (typeof window !== "undefined") {
      localStorage.setItem(PROJECT_STORAGE_KEY, proj.id);
    }
  }, []);

  const createProject = useCallback(
    async (name: string, description?: string): Promise<Project> => {
      // Use getSession for faster check
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        throw new Error("לא מחובר - יש להתחבר מחדש");
      }

      const userId = session.user.id;

      const { data: newProject, error: createError } = await supabase
        .from("projects")
        .insert({
          name,
          description: description || null,
          created_by: userId,
        })
        .select()
        .single();

      if (createError) {
        console.error("Create project error:", createError);
        throw new Error(createError.message);
      }

      // Auto-add as owner
      const { error: memberError } = await supabase
        .from("project_members")
        .insert({
          project_id: newProject.id,
          user_id: userId,
          role: "owner",
          accepted_at: new Date().toISOString(),
        });

      if (memberError) {
        console.error("Add member error:", memberError);
        // Project was created successfully, just the membership failed
        // Still proceed
      }

      const mapped = mapProject(newProject);
      setProjects((prev) => [mapped, ...prev]);
      setCurrentProject(mapped);
      return mapped;
    },
    [supabase, setCurrentProject]
  );

  return {
    project,
    projects,
    loading,
    error,
    setCurrentProject,
    createProject,
    refreshProjects: fetchProjects,
  };
}

// Map snake_case DB row to camelCase
function mapProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string) || undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
