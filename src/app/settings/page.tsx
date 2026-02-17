"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Settings, User, Palette, Loader2, Check, Lock, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useProject } from "@/hooks/use-project";
import { createClient } from "@/lib/supabase/client";
import { useAppStore } from "@/store/app-store";
import { showToast } from "@/store/notification-store";
import { useTranslation } from "react-i18next";
import MembersManagement from "@/components/settings/members-management";

export default function SettingsPage() {
  const { t } = useTranslation("settings");
  const { user } = useAuth();
  const { project, projects, setCurrentProject } = useProject();
  const { theme, setTheme } = useAppStore();
  const supabase = useMemo(() => createClient(), []);

  // Profile state
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Project state
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectSaving, setProjectSaving] = useState(false);
  const [projectSaved, setProjectSaved] = useState(false);

  // Password change state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState("");


  // Load profile
  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      setProfileLoading(true);
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) {
        setDisplayName(data.display_name || "");
        setAvatarUrl(data.avatar_url || "");
      } else {
        // Use user metadata as fallback
        setDisplayName(user.user_metadata?.display_name || user.email?.split("@")[0] || "");
      }
      setProfileLoading(false);
    };

    loadProfile();
  }, [user, supabase]);

  // Load project data
  useEffect(() => {
    if (!project) return;
    setProjectName(project.name);
    setProjectDescription(project.description || "");
  }, [project]);


  // Save profile
  const saveProfile = async () => {
    if (!user) return;
    setProfileSaving(true);

    await supabase.from("profiles").upsert({
      id: user.id,
      display_name: displayName,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    });

    setProfileSaving(false);
    setProfileSaved(true);
    showToast("success", t("profile.saveSuccess"));
    setTimeout(() => setProfileSaved(false), 2000);
  };

  // Change password
  const changePassword = async () => {
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError(t("password.minLength"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("password.mismatch"));
      return;
    }
    setPasswordSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordError(error.message);
      showToast("error", t("password.changeError"), error.message);
    } else {
      setPasswordSaved(true);
      setNewPassword("");
      setConfirmPassword("");
      showToast("success", t("password.changeSuccess"));
      setTimeout(() => setPasswordSaved(false), 2000);
    }
    setPasswordSaving(false);
  };

  // Save project
  const saveProject = async () => {
    if (!project) return;
    setProjectSaving(true);

    const { error } = await supabase
      .from("projects")
      .update({
        name: projectName,
        description: projectDescription || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);

    if (!error) {
      // Update local state
      setCurrentProject({
        ...project,
        name: projectName,
        description: projectDescription || undefined,
      });
    }

    setProjectSaving(false);
    setProjectSaved(true);
    setTimeout(() => setProjectSaved(false), 2000);
  };


  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-sm text-surface-500 mt-1">
          {t("subtitle")}
        </p>
      </div>

      {/* User Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-5 w-5 text-primary-500" />
            {t("profile.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {profileLoading ? (
            <div className="flex items-center gap-2 text-sm text-surface-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("profile.loading")}
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("profile.email")}</label>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  dir="ltr"
                  className="h-9 w-full rounded-lg border border-surface-200 bg-surface-100 px-3 text-sm text-surface-500 dark:border-surface-600 dark:bg-surface-800"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("profile.displayName")}</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t("profile.displayNamePlaceholder")}
                  className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("profile.avatarUrl")}</label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                  className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={saveProfile} disabled={profileSaving} size="sm">
                  {profileSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : profileSaved ? (
                    <>
                      <Check className="h-4 w-4 ml-2" />
                      {t("profile.saved")}
                    </>
                  ) : (
                    t("profile.save")
                  )}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Password Change */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-5 w-5 text-primary-500" />
            {t("password.title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">{t("password.newPassword")}</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setPasswordError(""); }}
              placeholder={t("password.newPasswordPlaceholder")}
              dir="ltr"
              className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">{t("password.confirmPassword")}</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(""); }}
              placeholder={t("password.confirmPasswordPlaceholder")}
              dir="ltr"
              className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
            />
          </div>
          {passwordError && (
            <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {passwordError}
            </div>
          )}
          <div className="flex justify-end">
            <Button
              onClick={changePassword}
              disabled={passwordSaving || !newPassword}
              size="sm"
            >
              {passwordSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : passwordSaved ? (
                <>
                  <Check className="h-4 w-4 ml-2" />
                  {t("password.changed")}
                </>
              ) : (
                t("password.change")
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-5 w-5 text-primary-500" />
            {t("theme.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { value: "light" as const, label: t("theme.light"), gradient: "from-surface-100 to-surface-300" },
                { value: "dark" as const, label: t("theme.dark"), gradient: "from-surface-700 to-surface-900" },
                { value: "system" as const, label: t("theme.system"), gradient: "from-surface-200 to-surface-600" },
              ]
            ).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all ${
                  theme === opt.value
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-950/30"
                    : "border-surface-200 bg-white hover:border-primary-300 dark:bg-surface-800 dark:border-surface-600"
                }`}
              >
                <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${opt.gradient}`} />
                <span className="text-sm font-medium">{opt.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Project Settings */}
      {project && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings className="h-5 w-5 text-primary-500" />
              {t("project.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Project selector */}
            {projects.length > 1 && (
              <div>
                <label className="mb-1.5 block text-sm font-medium">{t("project.currentProject")}</label>
                <select
                  value={project.id}
                  onChange={(e) => {
                    const selected = projects.find((p) => p.id === e.target.value);
                    if (selected) setCurrentProject(selected);
                  }}
                  className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("project.projectName")}</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="h-9 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">{t("project.description")}</label>
              <textarea
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200 resize-none"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={saveProject} disabled={projectSaving} size="sm">
                {projectSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : projectSaved ? (
                  <>
                    <Check className="h-4 w-4 ml-2" />
                    {t("project.saved")}
                  </>
                ) : (
                  t("project.save")
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Project Members - Enhanced Admin Panel */}
      {project && user && (
        <MembersManagement
          projectId={project.id}
          currentUserId={user.id}
        />
      )}
    </div>
  );
}
