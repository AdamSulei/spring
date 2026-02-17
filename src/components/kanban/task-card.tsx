"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Clock, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Task, Priority } from "@/types";

const priorityConfig: Record<
  Priority,
  { label: string; variant: "secondary" | "default" | "warning" | "error" }
> = {
  low: { label: "נמוכה", variant: "secondary" },
  medium: { label: "בינונית", variant: "default" },
  high: { label: "גבוהה", variant: "warning" },
  urgent: { label: "דחופה", variant: "error" },
};

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priority = priorityConfig[task.priority];

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="listitem"
      aria-label={`${task.title} — ${priority.label}`}
      className={cn(
        "group rounded-lg border border-surface-200 bg-white p-3 shadow-sm transition-all hover:shadow-md dark:border-surface-700 dark:bg-surface-800",
        isDragging && "opacity-50 shadow-lg ring-2 ring-primary-500"
      )}
    >
      {/* Drag Handle + Menu */}
      <div className="flex items-start justify-between mb-2">
        <button
          {...attributes}
          {...listeners}
          aria-label={`גרור משימה: ${task.title}`}
          className="cursor-grab active:cursor-grabbing p-0.5 -m-0.5 rounded hover:bg-surface-100 dark:hover:bg-surface-700 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
        >
          <GripVertical className="h-4 w-4 text-surface-400" />
        </button>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="rounded p-1 hover:bg-surface-100 dark:hover:bg-surface-700 opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreHorizontal className="h-4 w-4 text-surface-400" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              className="min-w-[140px] rounded-lg border border-surface-200 bg-white p-1 shadow-lg dark:border-surface-700 dark:bg-surface-800"
              sideOffset={5}
              align="end"
            >
              <DropdownMenu.Item
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm cursor-pointer outline-none hover:bg-surface-100 dark:hover:bg-surface-700"
                onSelect={() => onEdit(task)}
              >
                <Pencil className="h-3.5 w-3.5" />
                עריכה
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-surface-200 dark:bg-surface-700" />
              <DropdownMenu.Item
                className="flex items-center gap-2 rounded-md px-3 py-2 text-sm cursor-pointer outline-none text-error hover:bg-red-50 dark:hover:bg-red-950"
                onSelect={() => onDelete(task.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                מחיקה
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      {/* Title */}
      <h4 className="text-sm font-medium leading-snug mb-2">{task.title}</h4>

      {/* Description */}
      {task.description && (
        <p className="text-xs text-surface-500 dark:text-surface-400 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <Badge variant={priority.variant} className="text-[10px]">
          {priority.label}
        </Badge>

        {task.estimate && (
          <div className="flex items-center gap-1 text-xs text-surface-400">
            <Clock className="h-3 w-3" />
            {task.estimate}
          </div>
        )}
      </div>
    </div>
  );
}
