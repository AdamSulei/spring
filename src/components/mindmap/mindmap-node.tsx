"use client";

import React, { memo, useState } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { GripVertical, Pencil, Trash2, ChevronDown, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface MindmapNodeData {
  label: string;
  content?: string;
  nodeType: "primary" | "secondary" | "bridge" | "tertiary";
  collapsed: boolean;
  metadata: Record<string, unknown>;
  colors: {
    bg: string;
    border: string;
    text: string;
  };
  onEdit?: (nodeId: string) => void;
  onDelete?: (nodeId: string) => void;
}

function MindmapNodeComponent({ id, data, selected }: NodeProps<MindmapNodeData>) {
  const [showContent, setShowContent] = useState(!data.collapsed);
  const isPrimary = data.nodeType === "primary";

  return (
    <div
      className={cn(
        "rounded-xl border-2 shadow-sm transition-all duration-200",
        data.colors.bg,
        data.colors.border,
        selected && "ring-2 ring-primary-500 ring-offset-2 dark:ring-offset-surface-900",
        isPrimary ? "min-w-[240px] max-w-[320px]" : "min-w-[180px] max-w-[260px]"
      )}
    >
      {/* Target handle (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-primary-500 !border-primary-600 !w-3 !h-3"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2">
        <GripVertical className="h-3.5 w-3.5 text-surface-400 flex-shrink-0 cursor-grab" />
        <span
          className={cn(
            "flex-1 font-medium text-right leading-tight",
            data.colors.text,
            isPrimary ? "text-sm" : "text-xs"
          )}
        >
          {data.label}
        </span>

        {/* Actions */}
        <div className="flex items-center gap-0.5 flex-shrink-0">
          {data.content && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowContent(!showContent);
              }}
              className="p-0.5 rounded hover:bg-surface-200/50 dark:hover:bg-surface-700/50"
            >
              {showContent ? (
                <ChevronDown className="h-3 w-3 text-surface-400" />
              ) : (
                <ChevronLeft className="h-3 w-3 text-surface-400" />
              )}
            </button>
          )}

          {data.onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onEdit?.(id);
              }}
              className="p-0.5 rounded hover:bg-surface-200/50 dark:hover:bg-surface-700/50"
            >
              <Pencil className="h-3 w-3 text-surface-400" />
            </button>
          )}

          {data.onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                data.onDelete?.(id);
              }}
              className="p-0.5 rounded hover:bg-red-200/50 dark:hover:bg-red-900/50"
            >
              <Trash2 className="h-3 w-3 text-red-400" />
            </button>
          )}
        </div>
      </div>

      {/* Content preview */}
      {showContent && data.content && (
        <div className="border-t border-surface-200/50 dark:border-surface-700/50 px-3 py-2">
          <p className="text-xs text-surface-500 dark:text-surface-400 text-right line-clamp-3 leading-relaxed">
            {data.content}
          </p>
        </div>
      )}

      {/* Node type badge */}
      <div className="px-3 pb-2">
        <span className="inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-surface-200/50 dark:bg-surface-700/50 text-surface-500 dark:text-surface-400">
          {data.nodeType === "primary" && "ראשי"}
          {data.nodeType === "secondary" && "משני"}
          {data.nodeType === "bridge" && "גשר"}
          {data.nodeType === "tertiary" && "שלישוני"}
        </span>
      </div>

      {/* Source handle (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-primary-500 !border-primary-600 !w-3 !h-3"
      />
    </div>
  );
}

export const MindmapNodeType = memo(MindmapNodeComponent);
