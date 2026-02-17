"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  User,
  Shield,
  Loader2,
  Check,
  Users,
  AlertCircle,
  UserPlus,
  Trash2,
  Search,
  Filter,
  ChevronDown,
  Crown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { showToast } from "@/store/notification-store";
import { useTranslation } from "react-i18next";

interface Member {
  id: string;
  user_id: string;
  role: string;
  invited_at: string | null;
  accepted_at: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

interface MembersManagementProps {
  projectId: string;
  currentUserId: string;
}

type RoleFilterType = "" | "owner" | "admin" | "editor" | "viewer";

export default function MembersManagement({
  projectId,
  currentUserId,
}: MembersManagementProps) {
  const { t } = useTranslation("settings");

  // State
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilterType>("");
  const [changingRole, setChangingRole] = useState<string | null>(null);
  const [removingMember, setRemovingMember] = useState<string | null>(null);

  // Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Current user role
  const currentMember = members.find((m) => m.user_id === currentUserId);
  const isAdmin = currentMember?.role === "admin" || currentMember?.role === "owner";

  const roleLabels: Record<string, string> = {
    owner: t("members.roles.owner"),
    admin: t("members.roles.admin"),
    editor: t("members.roles.editor"),
    viewer: t("members.roles.viewer"),
  };

  const roleBadgeColors: Record<string, string> = {
    owner: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    admin: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    editor: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    viewer: "bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-300",
  };

  const roleIcons: Record<string, React.ReactNode> = {
    owner: <Crown className="h-3 w-3" />,
    admin: <Shield className="h-3 w-3" />,
    editor: <Check className="h-3 w-3" />,
    viewer: <User className="h-3 w-3" />,
  };

  // Fetch members
  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.set("role", roleFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(
        `/api/projects/${projectId}/members?${params.toString()}`
      );
      const json = await res.json();
      if (res.ok && json.data) {
        setMembers(json.data);
      }
    } catch {
      showToast("error", t("members.connectionError"));
    }
    setLoading(false);
  }, [projectId, roleFilter, searchQuery, t]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // Change member role
  const changeRole = async (memberId: string, newRole: string) => {
    setChangingRole(memberId);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/members/${memberId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: newRole }),
        }
      );
      const json = await res.json();
      if (res.ok) {
        setMembers((prev) =>
          prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
        );
        showToast("success", t("members.roleChanged"));
      } else {
        showToast("error", json.error || t("members.roleChangeError"));
      }
    } catch {
      showToast("error", t("members.connectionError"));
    }
    setChangingRole(null);
  };

  // Remove member
  const removeMember = async (memberId: string, displayName: string | null) => {
    const name = displayName || t("members.defaultName");
    if (!confirm(t("members.removeConfirmName", { name }))) return;

    setRemovingMember(memberId);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/members/${memberId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (res.ok) {
        setMembers((prev) => prev.filter((m) => m.id !== memberId));
        showToast("success", t("members.removedSuccess"));
      } else {
        showToast("error", json.error || t("members.removeError"));
      }
    } catch {
      showToast("error", t("members.connectionError"));
    }
    setRemovingMember(null);
  };

  // Invite member
  const inviteMember = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    setInviteMessage(null);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setInviteMessage({ type: "success", text: t("members.inviteSuccess") });
        setInviteEmail("");
        showToast("success", t("members.inviteSuccess"));
        fetchMembers(); // Reload members
      } else {
        setInviteMessage({
          type: "error",
          text: json.error || t("members.inviteError"),
        });
      }
    } catch {
      setInviteMessage({ type: "error", text: t("members.connectionError") });
    }
    setInviting(false);
  };

  // Count members by role
  const roleCounts = members.reduce(
    (acc, m) => {
      acc[m.role] = (acc[m.role] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-5 w-5 text-primary-500" />
            {t("members.title")}
            <span className="mr-2 inline-flex items-center justify-center rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700 dark:bg-primary-900 dark:text-primary-300">
              {members.length}
            </span>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Invite Form - only for admins/owners */}
        {isAdmin && (
          <div className="rounded-lg border border-dashed border-surface-300 p-4 dark:border-surface-600">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <UserPlus className="h-4 w-4 text-primary-500" />
              {t("members.invite")}
            </h4>
            <div className="flex gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder={t("members.emailPlaceholder")}
                dir="ltr"
                className="h-9 flex-1 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && inviteEmail) inviteMember();
                }}
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="h-9 rounded-lg border border-surface-200 bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
              >
                <option value="viewer">{t("members.roleOptions.viewer")}</option>
                <option value="editor">{t("members.roleOptions.editor")}</option>
                <option value="admin">{t("members.roleOptions.admin")}</option>
              </select>
              <Button
                size="sm"
                onClick={inviteMember}
                disabled={inviting || !inviteEmail}
              >
                {inviting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 ml-1" />
                    {t("members.inviteButton")}
                  </>
                )}
              </Button>
            </div>
            {inviteMessage && (
              <div
                className={`mt-2 flex items-center gap-2 text-sm ${
                  inviteMessage.type === "success"
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {inviteMessage.type === "success" ? (
                  <Check className="h-4 w-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                )}
                {inviteMessage.text}
              </div>
            )}
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("members.searchPlaceholder")}
              className="h-9 w-full rounded-lg border border-surface-200 bg-white pr-9 pl-3 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
            />
          </div>

          {/* Role Filter */}
          <div className="relative">
            <Filter className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilterType)}
              className="h-9 appearance-none rounded-lg border border-surface-200 bg-white pr-9 pl-8 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-surface-600 dark:bg-surface-900 dark:text-surface-200"
            >
              <option value="">{t("members.allRoles")}</option>
              <option value="owner">{t("members.roles.owner")}</option>
              <option value="admin">{t("members.roles.admin")}</option>
              <option value="editor">{t("members.roles.editor")}</option>
              <option value="viewer">{t("members.roles.viewer")}</option>
            </select>
            <ChevronDown className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400 pointer-events-none" />
          </div>
        </div>

        {/* Role Summary */}
        <div className="flex flex-wrap gap-2">
          {Object.entries(roleCounts).map(([role, count]) => (
            <button
              key={role}
              onClick={() =>
                setRoleFilter(roleFilter === role ? "" : (role as RoleFilterType))
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                roleFilter === role
                  ? "ring-2 ring-primary-500 ring-offset-1"
                  : ""
              } ${roleBadgeColors[role] || "bg-surface-100 text-surface-600"}`}
            >
              {roleIcons[role]}
              {roleLabels[role] || role}
              <span className="font-bold">{count}</span>
            </button>
          ))}
        </div>

        {/* Members List */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-surface-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            {t("members.loading")}
          </div>
        ) : members.length === 0 ? (
          <div className="py-8 text-center">
            <Users className="mx-auto h-10 w-10 text-surface-300" />
            <p className="mt-2 text-sm text-surface-500">{t("members.empty")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {members.map((member) => {
              const isOwner = member.role === "owner";
              const isSelf = member.user_id === currentUserId;
              const canEditRole = isAdmin && !isOwner && !isSelf;
              const canRemove = isAdmin && !isOwner && !isSelf;

              return (
                <div
                  key={member.id}
                  className="group flex items-center justify-between rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 transition-colors hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:hover:bg-surface-750"
                >
                  {/* Member Info */}
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={member.display_name || ""}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900">
                        <User className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {member.display_name || t("members.defaultName")}
                        </p>
                        {isSelf && (
                          <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-600 dark:bg-primary-900/50 dark:text-primary-400">
                            {t("members.you")}
                          </span>
                        )}
                      </div>
                      {member.invited_at && (
                        <p className="text-[11px] text-surface-400">
                          {t("members.joinedAt")}{" "}
                          {new Date(member.invited_at).toLocaleDateString("he-IL")}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Role & Actions */}
                  <div className="flex items-center gap-2">
                    {canEditRole ? (
                      // Editable role dropdown
                      <div className="relative">
                        {changingRole === member.id ? (
                          <div className="flex items-center gap-1 rounded-full bg-surface-100 px-3 py-1 dark:bg-surface-700">
                            <Loader2 className="h-3 w-3 animate-spin" />
                          </div>
                        ) : (
                          <select
                            value={member.role}
                            onChange={(e) => changeRole(member.id, e.target.value)}
                            className={`cursor-pointer appearance-none rounded-full border-0 px-3 py-1 text-xs font-medium outline-none transition-all ${roleBadgeColors[member.role]}`}
                          >
                            <option value="viewer">
                              {t("members.roleOptions.viewer")}
                            </option>
                            <option value="editor">
                              {t("members.roleOptions.editor")}
                            </option>
                            <option value="admin">
                              {t("members.roleOptions.admin")}
                            </option>
                          </select>
                        )}
                      </div>
                    ) : (
                      // Non-editable role badge
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadgeColors[member.role]}`}
                      >
                        {roleIcons[member.role]}
                        {roleLabels[member.role] || member.role}
                      </span>
                    )}

                    {/* Remove button */}
                    {canRemove && (
                      <button
                        onClick={() =>
                          removeMember(member.id, member.display_name)
                        }
                        disabled={removingMember === member.id}
                        className="rounded-md p-1.5 text-red-500 opacity-0 transition-all hover:bg-red-50 group-hover:opacity-100 dark:hover:bg-red-950/30"
                        title={t("members.removeTitle")}
                      >
                        {removingMember === member.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
