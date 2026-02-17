import { createClient } from "@/lib/supabase/server";
import { errorResponse } from "@/lib/api-utils";

type RoleName = "viewer" | "editor" | "admin" | "owner";
const roleHierarchy: Record<RoleName, number> = { viewer: 0, editor: 1, admin: 2, owner: 3 };

/**
 * Get the authenticated user from the request.
 * Returns the user or an error response to send back.
 */
export async function getAuthUser() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, error: errorResponse("לא מחובר", 401) };
  }

  return { user, error: null };
}

/**
 * Require authentication - returns user or error object.
 * Used by AI agent endpoints and complex API routes.
 */
export async function requireAuth(): Promise<
  { user: { id: string; email?: string } } | { error: string }
> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: "לא מחובר" };
  }

  return { user: { id: user.id, email: user.email } };
}

/**
 * Check if a user is a member of a project with a minimum role.
 */
export async function checkProjectAccess(
  userId: string,
  projectId: string,
  minRole: RoleName = "viewer"
) {
  const supabase = createClient();

  const { data: member, error } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .single();

  if (error || !member) {
    return { hasAccess: false, role: null };
  }

  const userLevel = roleHierarchy[member.role as RoleName] ?? 0;
  const requiredLevel = roleHierarchy[minRole];

  return {
    hasAccess: userLevel >= requiredLevel,
    role: member.role,
  };
}

/**
 * Combined auth + project access check.
 * Returns authenticated user or an error Response.
 * Verifies user is a member of the specified project with the required role.
 */
export async function getAuthUserWithProjectAccess(
  projectId: string,
  minRole: RoleName = "viewer"
) {
  // Step 1: Authenticate
  const { user, error: authError } = await getAuthUser();
  if (authError) return { user: null, error: authError };

  // Step 2: Check project membership
  const { hasAccess, role } = await checkProjectAccess(user!.id, projectId, minRole);
  if (!hasAccess) {
    return {
      user: null,
      error: errorResponse("אין לך גישה לפרויקט זה", 403),
    };
  }

  return { user: user!, role, error: null };
}
