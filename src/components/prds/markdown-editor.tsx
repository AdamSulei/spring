"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Eye, Edit3, Bold, Italic, List, ListOrdered, Link, Code, Heading1, Heading2, Heading3 } from "lucide-react";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
}

type ToolbarAction = {
  icon: React.ElementType;
  label: string;
  action: (text: string, selStart: number, selEnd: number) => { text: string; cursor: number };
};

const toolbarActions: ToolbarAction[] = [
  {
    icon: Heading1,
    label: "כותרת 1",
    action: (text, selStart, selEnd) => {
      const prefix = "# ";
      const selectedText = text.substring(selStart, selEnd) || "כותרת";
      const newText = text.substring(0, selStart) + prefix + selectedText + text.substring(selEnd);
      return { text: newText, cursor: selStart + prefix.length + selectedText.length };
    },
  },
  {
    icon: Heading2,
    label: "כותרת 2",
    action: (text, selStart, selEnd) => {
      const prefix = "## ";
      const selectedText = text.substring(selStart, selEnd) || "כותרת";
      const newText = text.substring(0, selStart) + prefix + selectedText + text.substring(selEnd);
      return { text: newText, cursor: selStart + prefix.length + selectedText.length };
    },
  },
  {
    icon: Heading3,
    label: "כותרת 3",
    action: (text, selStart, selEnd) => {
      const prefix = "### ";
      const selectedText = text.substring(selStart, selEnd) || "כותרת";
      const newText = text.substring(0, selStart) + prefix + selectedText + text.substring(selEnd);
      return { text: newText, cursor: selStart + prefix.length + selectedText.length };
    },
  },
  {
    icon: Bold,
    label: "מודגש",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "טקסט";
      const newText = text.substring(0, selStart) + "**" + selectedText + "**" + text.substring(selEnd);
      return { text: newText, cursor: selStart + 2 + selectedText.length };
    },
  },
  {
    icon: Italic,
    label: "נטוי",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "טקסט";
      const newText = text.substring(0, selStart) + "*" + selectedText + "*" + text.substring(selEnd);
      return { text: newText, cursor: selStart + 1 + selectedText.length };
    },
  },
  {
    icon: Code,
    label: "קוד",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "code";
      const newText = text.substring(0, selStart) + "`" + selectedText + "`" + text.substring(selEnd);
      return { text: newText, cursor: selStart + 1 + selectedText.length };
    },
  },
  {
    icon: List,
    label: "רשימה",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "פריט";
      const newText = text.substring(0, selStart) + "- " + selectedText + text.substring(selEnd);
      return { text: newText, cursor: selStart + 2 + selectedText.length };
    },
  },
  {
    icon: ListOrdered,
    label: "רשימה ממוספרת",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "פריט";
      const newText = text.substring(0, selStart) + "1. " + selectedText + text.substring(selEnd);
      return { text: newText, cursor: selStart + 3 + selectedText.length };
    },
  },
  {
    icon: Link,
    label: "קישור",
    action: (text, selStart, selEnd) => {
      const selectedText = text.substring(selStart, selEnd) || "טקסט";
      const newText = text.substring(0, selStart) + "[" + selectedText + "](url)" + text.substring(selEnd);
      return { text: newText, cursor: selStart + selectedText.length + 3 };
    },
  },
];

export function MarkdownEditor({ value, onChange, placeholder = "כתוב כאן...", minHeight = "300px" }: MarkdownEditorProps) {
  const [mode, setMode] = useState<"edit" | "preview" | "split">("edit");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const handleToolbarAction = (action: ToolbarAction["action"]) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const selStart = textarea.selectionStart;
    const selEnd = textarea.selectionEnd;
    const result = action(value, selStart, selEnd);

    onChange(result.text);

    // Restore cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(result.cursor, result.cursor);
    }, 0);
  };

  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-700 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 px-2 py-1">
        {/* Formatting tools */}
        <div className="flex items-center gap-0.5">
          {toolbarActions.map((action, i) => (
            <button
              key={i}
              onClick={() => handleToolbarAction(action.action)}
              title={action.label}
              className="rounded p-1.5 text-surface-500 hover:bg-surface-200 hover:text-surface-700 dark:hover:bg-surface-700 dark:hover:text-surface-300 transition-colors"
            >
              <action.icon className="h-4 w-4" />
            </button>
          ))}
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 rounded-lg bg-surface-200 dark:bg-surface-700 p-0.5">
          <button
            onClick={() => setMode("edit")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              mode === "edit"
                ? "bg-white dark:bg-surface-600 text-foreground shadow-sm"
                : "text-surface-500 hover:text-surface-700"
            )}
          >
            <Edit3 className="h-3 w-3" />
            עריכה
          </button>
          <button
            onClick={() => setMode("split")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              mode === "split"
                ? "bg-white dark:bg-surface-600 text-foreground shadow-sm"
                : "text-surface-500 hover:text-surface-700"
            )}
          >
            מפוצל
          </button>
          <button
            onClick={() => setMode("preview")}
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              mode === "preview"
                ? "bg-white dark:bg-surface-600 text-foreground shadow-sm"
                : "text-surface-500 hover:text-surface-700"
            )}
          >
            <Eye className="h-3 w-3" />
            תצוגה
          </button>
        </div>
      </div>

      {/* Content */}
      <div className={cn("flex", mode === "split" ? "divide-x divide-surface-200 dark:divide-surface-700" : "")}>
        {/* Editor */}
        {(mode === "edit" || mode === "split") && (
          <div className={cn(mode === "split" ? "w-1/2" : "w-full")}>
            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              dir="auto"
              className="w-full bg-white dark:bg-surface-900 p-4 text-sm text-foreground outline-none resize-none font-mono leading-relaxed"
              style={{ minHeight }}
            />
          </div>
        )}

        {/* Preview */}
        {(mode === "preview" || mode === "split") && (
          <div className={cn(mode === "split" ? "w-1/2" : "w-full")}>
            <div
              className="prose prose-sm dark:prose-invert max-w-none p-4 text-right"
              style={{ minHeight }}
              dir="auto"
            >
              {value ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
              ) : (
                <p className="text-surface-400 italic">{placeholder}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 px-3 py-1">
        <span className="text-xs text-surface-400">
          {value.length} תווים &middot; {value.split("\n").length} שורות
        </span>
        <span className="text-xs text-surface-400">Markdown</span>
      </div>
    </div>
  );
}
