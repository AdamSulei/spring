"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus, Filter, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { KanbanColumn } from "@/components/kanban/kanban-column";
import { TaskCard } from "@/components/kanban/task-card";
import { TaskDialog } from "@/components/kanban/task-dialog";
import { useProjectContext } from "@/components/project-provider";
import { createClient } from "@/lib/supabase/client";
import { showToast } from "@/store/notification-store";
import type { Task, TaskStatus } from "@/types";

interface FeatureOption {
  id: string;
  title: string;
}

const priorityLabels: Record<string, string> = {
  urgent: "דחופה",
  high: "גבוהה",
  medium: "בינונית",
  low: "נמוכה",
};

const COLUMNS: { id: TaskStatus; labelKey: string }[] = [
  { id: "todo", labelKey: "columns.todo" },
  { id: "in_progress", labelKey: "columns.in_progress" },
  { id: "on_hold", labelKey: "columns.on_hold" },
  { id: "done", labelKey: "columns.done" },
];

export default function KanbanPage() {
  const { t } = useTranslation("kanban");
  const { project } = useProjectContext();
  const supabase = useMemo(() => createClient(), []);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Filter state
  const [features, setFeatures] = useState<FeatureOption[]>([]);
  const [filterFeatureId, setFilterFeatureId] = useState<string>("");
  const [filterPriority, setFilterPriority] = useState<string>("");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  // Fetch features for filter dropdown
  const fetchFeatures = useCallback(async () => {
    if (!project) return;
    const { data } = await supabase
      .from("features")
      .select("id, title")
      .eq("project_id", project.id)
      .order("title", { ascending: true });
    if (data) setFeatures(data);
  }, [project, supabase]);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  // Fetch tasks from API
  const fetchTasks = useCallback(async () => {
    if (!project) return;
    setLoading(true);
    try {
      let url = `/api/tasks?projectId=${project.id}&pageSize=100`;
      if (filterFeatureId) {
        url += `&featureId=${filterFeatureId}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      if (json.data?.data) {
        setTasks(json.data.data.map(mapTaskFromApi));
      } else if (Array.isArray(json.data)) {
        setTasks(json.data.map(mapTaskFromApi));
      }
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
    } finally {
      setLoading(false);
    }
  }, [project, filterFeatureId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const getColumnTasks = useCallback(
    (status: TaskStatus) =>
      tasks
        .filter((t) => t.status === status)
        .filter((t) => !filterPriority || t.priority === filterPriority)
        .sort((a, b) => a.position - b.position),
    [tasks, filterPriority]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const draggedTask = tasks.find((t) => t.id === active.id);
    if (!draggedTask) return;

    // If dropped over a column
    const overColumn = COLUMNS.find((c) => c.id === over.id);
    if (overColumn && draggedTask.status !== overColumn.id) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === active.id ? { ...t, status: overColumn.id } : t
        )
      );
      return;
    }

    // If dropped over another task
    const overTask = tasks.find((t) => t.id === over.id);
    if (overTask && draggedTask.status !== overTask.status) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === active.id ? { ...t, status: overTask.status } : t
        )
      );
    }
  };

  const handleDragEnd = async () => {
    if (!activeTask) return;
    const updatedTask = tasks.find((t) => t.id === activeTask.id);
    if (updatedTask && updatedTask.status !== activeTask.status) {
      // Save status change to API (optimistic — already updated in UI)
      try {
        await fetch(`/api/tasks/${updatedTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: updatedTask.status }),
        });
        showToast("success", t("task.statusChanged"));
      } catch (err) {
        console.error("Failed to update task status:", err);
        showToast("error", t("task.saveError"));
        // Revert on error
        setTasks((prev) =>
          prev.map((t) =>
            t.id === activeTask.id ? { ...t, status: activeTask.status } : t
          )
        );
      }
    }
    setActiveTask(null);
  };

  const handleCreateTask = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (!project) return;

    try {
      if (editingTask) {
        // Update existing task
        const res = await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: taskData.title,
            description: taskData.description,
            status: taskData.status,
            priority: taskData.priority,
            estimate: taskData.estimate,
            featureId: taskData.featureId || null,
            assigneeId: taskData.assigneeId || null,
          }),
        });
        const json = await res.json();
        if (json.data) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === editingTask.id ? mapTaskFromApi(json.data) : t
            )
          );
          showToast("success", t("task.updated"));
        }
      } else {
        // Create new task
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: project.id,
            title: taskData.title || t("task.newTask"),
            description: taskData.description,
            status: taskData.status || "todo",
            priority: taskData.priority || "medium",
            estimate: taskData.estimate,
            featureId: taskData.featureId || undefined,
            assigneeId: taskData.assigneeId || undefined,
            position: getColumnTasks(taskData.status || "todo").length,
          }),
        });
        const json = await res.json();
        if (json.data) {
          setTasks((prev) => [...prev, mapTaskFromApi(json.data)]);
          showToast("success", t("task.created"));
        }
      }
    } catch (err) {
      console.error("Failed to save task:", err);
      showToast("error", t("task.saveError"));
    }
    setDialogOpen(false);
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast("success", t("task.deleted"));
    } catch (err) {
      console.error("Failed to delete task:", err);
      showToast("error", t("task.deleteError"));
    }
  };

  const selectedFeatureName = features.find(
    (f) => f.id === filterFeatureId
  )?.title;

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-surface-500 mt-1">
            {t("totalTasks", { count: tasks.length })}
            {selectedFeatureName && (
              <span className="mr-2 text-primary-600 dark:text-primary-400">
                · {selectedFeatureName}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Feature Filter */}
          <div className="relative">
            <Button
              variant={filterFeatureId ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            >
              <Filter className="h-4 w-4 ml-2" />
              {filterFeatureId ? selectedFeatureName : t("filters.byFeature")}
            </Button>
            {filterFeatureId && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setFilterFeatureId("");
                  setShowFilterDropdown(false);
                }}
                className="absolute -top-1 -left-1 h-4 w-4 rounded-full bg-red-500 text-white flex items-center justify-center text-[10px]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
            {showFilterDropdown && (
              <div className="absolute z-50 top-full mt-1 right-0 w-64 rounded-lg border border-surface-200 bg-white shadow-lg dark:border-surface-700 dark:bg-surface-800 max-h-60 overflow-y-auto">
                <button
                  className={`w-full text-right px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 ${
                    !filterFeatureId
                      ? "bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400"
                      : ""
                  }`}
                  onClick={() => {
                    setFilterFeatureId("");
                    setShowFilterDropdown(false);
                  }}
                >
                  {t("filters.allFeatures")}
                </button>
                {features.map((f) => (
                  <button
                    key={f.id}
                    className={`w-full text-right px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 ${
                      filterFeatureId === f.id
                        ? "bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400"
                        : ""
                    }`}
                    onClick={() => {
                      setFilterFeatureId(f.id);
                      setShowFilterDropdown(false);
                    }}
                  >
                    {f.title}
                  </button>
                ))}
                {features.length === 0 && (
                  <p className="px-3 py-2 text-sm text-surface-400">
                    {t("filters.noFeatures")}
                  </p>
                )}
              </div>
            )}
          </div>
          {/* Priority Filter */}
          <div className="relative">
            <Button
              variant={filterPriority ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setShowPriorityDropdown(!showPriorityDropdown);
                setShowFilterDropdown(false);
              }}
            >
              <Filter className="h-4 w-4 ml-2" />
              {filterPriority ? priorityLabels[filterPriority] : t("filters.byPriority")}
            </Button>
            {filterPriority && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setFilterPriority("");
                  setShowPriorityDropdown(false);
                }}
                className="absolute -top-1 -left-1 h-4 w-4 rounded-full bg-red-500 text-white flex items-center justify-center text-[10px]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
            {showPriorityDropdown && (
              <div className="absolute z-50 top-full mt-1 right-0 w-48 rounded-lg border border-surface-200 bg-white shadow-lg dark:border-surface-700 dark:bg-surface-800">
                <button
                  className={`w-full text-right px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 ${
                    !filterPriority ? "bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400" : ""
                  }`}
                  onClick={() => { setFilterPriority(""); setShowPriorityDropdown(false); }}
                >
                  {t("filters.allPriorities")}
                </button>
                {(["urgent", "high", "medium", "low"] as const).map((p) => (
                  <button
                    key={p}
                    className={`w-full text-right px-3 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 ${
                      filterPriority === p ? "bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400" : ""
                    }`}
                    onClick={() => { setFilterPriority(p); setShowPriorityDropdown(false); }}
                  >
                    {priorityLabels[p]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button size="sm" onClick={handleCreateTask}>
            <Plus className="h-4 w-4 ml-2" />
            {t("task.newTask")}
          </Button>
        </div>
      </div>

      {/* Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {COLUMNS.map((column) => {
            const columnTasks = getColumnTasks(column.id);
            return (
              <KanbanColumn
                key={column.id}
                id={column.id}
                title={t(column.labelKey)}
                count={columnTasks.length}
              >
                <SortableContext
                  items={columnTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={handleEditTask}
                      onDelete={handleDeleteTask}
                    />
                  ))}
                </SortableContext>
                {columnTasks.length === 0 && (
                  <p className="text-center text-sm text-surface-400 py-8">
                    {t("task.noTasks")}
                  </p>
                )}
              </KanbanColumn>
            );
          })}
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} onEdit={() => {}} onDelete={() => {}} />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Task Dialog */}
      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editingTask}
        onSave={handleSaveTask}
      />
    </div>
  );
}

// Map snake_case API response to camelCase Task
function mapTaskFromApi(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    projectId: (row.project_id as string) || "",
    title: row.title as string,
    description: (row.description as string) || undefined,
    status: (row.status as TaskStatus) || "todo",
    priority: (row.priority as Task["priority"]) || "medium",
    estimate: (row.estimate as string) || undefined,
    featureId: (row.feature_id as string) || undefined,
    assigneeId: (row.assignee_id as string) || undefined,
    position: (row.position as number) || 0,
    createdAt: (row.created_at as string) || "",
    updatedAt: (row.updated_at as string) || "",
  };
}
