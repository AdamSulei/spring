"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useProjectContext } from "@/components/project-provider";
import { createClient } from "@/lib/supabase/client";
import type { Task, TaskStatus, Priority } from "@/types";

interface FeatureOption {
  id: string;
  title: string;
}

interface MemberOption {
  user_id: string;
  display_name: string;
}

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  onSave: (data: Partial<Task>) => void;
}

export function TaskDialog({ open, onOpenChange, task, onSave }: TaskDialogProps) {
  const { t } = useTranslation("kanban");
  const { project } = useProjectContext();
  const supabase = useMemo(() => createClient(), []);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [estimate, setEstimate] = useState("");
  const [featureId, setFeatureId] = useState<string>("");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [features, setFeatures] = useState<FeatureOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);

  // Load features and members for the dropdowns
  const loadOptions = useCallback(async () => {
    if (!project) return;

    const [featuresRes, membersRes] = await Promise.all([
      supabase
        .from("features")
        .select("id, title")
        .eq("project_id", project.id)
        .order("title", { ascending: true }),
      supabase
        .from("project_members")
        .select("user_id")
        .eq("project_id", project.id),
    ]);

    if (featuresRes.data) setFeatures(featuresRes.data);

    if (membersRes.data && membersRes.data.length > 0) {
      const userIds = membersRes.data.map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", userIds);

      if (profiles) {
        setMembers(
          profiles.map((p) => ({
            user_id: p.id,
            display_name: p.display_name || "משתמש",
          }))
        );
      }
    }
  }, [project, supabase]);

  useEffect(() => {
    if (open) loadOptions();
  }, [open, loadOptions]);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setPriority(task.priority);
      setStatus(task.status);
      setEstimate(task.estimate || "");
      setFeatureId(task.featureId || "");
      setAssigneeId(task.assigneeId || "");
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setStatus("todo");
      setEstimate("");
      setFeatureId("");
      setAssigneeId("");
    }
  }, [task, open]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      title,
      description,
      priority,
      status,
      estimate,
      featureId: featureId || undefined,
      assigneeId: assigneeId || undefined,
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fade-in" />
        <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg rounded-xl border border-surface-200 bg-white p-6 shadow-xl dark:border-surface-700 dark:bg-surface-800 animate-fade-in">
          <div className="flex items-center justify-between mb-6">
            <Dialog.Title className="text-lg font-semibold">
              {task ? t("task.editTask") : t("task.newTask")}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="rounded-md p-1.5 hover:bg-surface-100 dark:hover:bg-surface-700">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                {t("task.title")}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder={t("task.titlePlaceholder")}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                {t("task.description")}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200 min-h-[80px] resize-none"
                dir="rtl"
                placeholder={t("task.descriptionPlaceholder")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Feature selection */}
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("task.feature")}
                </label>
                <select
                  value={featureId}
                  onChange={(e) => setFeatureId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="">{t("task.noFeature")}</option>
                  {features.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assignee selection */}
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("task.assignee")}
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="">{t("task.unassigned")}</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.display_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Priority */}
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("task.priority")}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="low">{t("priorities.low")}</option>
                  <option value="medium">{t("priorities.medium")}</option>
                  <option value="high">{t("priorities.high")}</option>
                  <option value="urgent">{t("priorities.urgent")}</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  {t("task.status")}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  <option value="todo">{t("statuses.todo")}</option>
                  <option value="in_progress">{t("statuses.in_progress")}</option>
                  <option value="on_hold">{t("statuses.on_hold")}</option>
                  <option value="done">{t("statuses.done")}</option>
                </select>
              </div>
            </div>

            {/* Estimate */}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                {t("task.estimate")}
              </label>
              <input
                type="text"
                value={estimate}
                onChange={(e) => setEstimate(e.target.value)}
                className="w-full h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                dir="rtl"
                placeholder={t("task.estimatePlaceholder")}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-surface-200 dark:border-surface-700">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("actions.cancel")}
            </Button>
            <Button onClick={handleSave} disabled={!title.trim()}>
              {task ? t("actions.update") : t("actions.create")}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
