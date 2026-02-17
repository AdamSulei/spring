import { create } from "zustand";
import type { Task, Feature } from "@/types";

interface ProjectState {
  tasks: Task[];
  features: Feature[];
  selectedFeatureId: string | null;
  isLoading: boolean;

  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  removeTask: (id: string) => void;
  moveTask: (id: string, status: Task["status"]) => void;

  setFeatures: (features: Feature[]) => void;
  addFeature: (feature: Feature) => void;
  updateFeature: (id: string, updates: Partial<Feature>) => void;
  removeFeature: (id: string) => void;
  setSelectedFeatureId: (id: string | null) => void;

  setLoading: (loading: boolean) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  tasks: [],
  features: [],
  selectedFeatureId: null,
  isLoading: false,

  setTasks: (tasks) => set({ tasks }),
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  updateTask: (id, updates) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    })),
  removeTask: (id) =>
    set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
  moveTask: (id, status) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    })),

  setFeatures: (features) => set({ features }),
  addFeature: (feature) =>
    set((state) => ({ features: [...state.features, feature] })),
  updateFeature: (id, updates) =>
    set((state) => ({
      features: state.features.map((f) =>
        f.id === id ? { ...f, ...updates } : f
      ),
    })),
  removeFeature: (id) =>
    set((state) => ({ features: state.features.filter((f) => f.id !== id) })),
  setSelectedFeatureId: (id) => set({ selectedFeatureId: id }),

  setLoading: (loading) => set({ isLoading: loading }),
}));
