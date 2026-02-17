"use client";

import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "@/types";

const columnColors: Record<TaskStatus, string> = {
  todo: "border-t-surface-400",
  in_progress: "border-t-primary-500",
  on_hold: "border-t-warning",
  done: "border-t-success",
};

const dotColors: Record<TaskStatus, string> = {
  todo: "bg-surface-400",
  in_progress: "bg-primary-500",
  on_hold: "bg-warning",
  done: "bg-success",
};

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  count: number;
  children: React.ReactNode;
}

export function KanbanColumn({ id, title, count, children }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      role="region"
      aria-label={`${title} — ${count} משימות`}
      className={cn(
        "flex flex-col rounded-xl border border-surface-200 bg-surface-50/50 border-t-4 min-h-[60vh] dark:border-surface-700 dark:bg-surface-900/50 transition-colors",
        columnColors[id],
        isOver && "bg-primary-50/50 dark:bg-primary-950/50 border-primary-200 dark:border-primary-800"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between p-4 pb-2">
        <div className="flex items-center gap-2">
          <div className={cn("h-2.5 w-2.5 rounded-full", dotColors[id])} aria-hidden="true" />
          <h3 className="font-semibold text-sm">{title}</h3>
        </div>
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-200 text-xs font-medium dark:bg-surface-700"
          aria-label={`${count} משימות`}
        >
          {count}
        </span>
      </div>

      {/* Tasks */}
      <div className="flex flex-col gap-2 p-3 pt-1 flex-1" role="list">{children}</div>
    </div>
  );
}
