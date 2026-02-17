import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";

/**
 * GET /api/admin/auth-stats
 * Returns authentication and security KPIs.
 * Requires admin/owner role on at least one project.
 */
export async function GET(_request: NextRequest) {
  try {
    // Verify the user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return errorResponse("לא מחובר", 401);
    }

    // Check if user is admin/owner of any project
    const { data: memberships } = await supabase
      .from("project_members")
      .select("role")
      .eq("user_id", user.id)
      .in("role", ["admin", "owner"]);

    if (!memberships || memberships.length === 0) {
      return errorResponse("נדרשות הרשאות מנהל", 403);
    }

    // Use admin client for privileged queries
    const adminClient = createAdminClient();

    // Get total user count
    const {
      data: { users: _initialCheck },
      error: usersError,
    } = await adminClient.auth.admin.listUsers({ perPage: 1, page: 1 });

    // Get all user count (the listUsers returns total in metadata)
    let totalUsers = 0;
    let recentSignups = 0;
    let confirmedUsers = 0;

    if (!usersError) {
      // Get full user list for stats (limited to 1000)
      const { data: allUsersData } = await adminClient.auth.admin.listUsers({
        perPage: 1000,
        page: 1,
      });

      if (allUsersData?.users) {
        totalUsers = allUsersData.users.length;

        // Recent signups - last 7 days
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        recentSignups = allUsersData.users.filter(
          (u) => new Date(u.created_at) > weekAgo
        ).length;

        // Confirmed users
        confirmedUsers = allUsersData.users.filter(
          (u) => u.email_confirmed_at
        ).length;
      }
    }

    // Get project-level stats
    const { data: projects } = await supabase
      .from("projects")
      .select("id, name")
      .limit(100);

    const projectCount = projects?.length || 0;

    // Get total members across all projects
    const { count: totalMembers } = await supabase
      .from("project_members")
      .select("*", { count: "exact", head: true });

    // Get user's projects where they are admin/owner for per-project breakdown
    const userAdminProjects = memberships
      .filter((m) => m.role === "admin" || m.role === "owner")
      .length;

    // Security features status
    const securityChecklist = [
      {
        id: "rls",
        name: "Row Level Security (RLS)",
        enabled: true,
        description: "מדיניות RLS מופעלת על כל הטבלאות",
      },
      {
        id: "rate_limit",
        name: "הגבלת קצב בקשות",
        enabled: true,
        description: "Rate limiting מופעל על API routes",
      },
      {
        id: "security_headers",
        name: "כותרות אבטחה",
        enabled: true,
        description: "X-Content-Type-Options, X-Frame-Options, CSP",
      },
      {
        id: "csrf",
        name: "הגנת CSRF",
        enabled: true,
        description: "בדיקת Origin/Referer לבקשות mutation",
      },
      {
        id: "auth_middleware",
        name: "Middleware אימות",
        enabled: true,
        description: "הגנה על routes מוגנים ב-middleware",
      },
      {
        id: "input_validation",
        name: "ולידציית קלט",
        enabled: true,
        description: "Zod schemas לכל הקלטים ב-API",
      },
      {
        id: "rbac",
        name: "בקרת גישה מבוססת תפקידים",
        enabled: true,
        description: "RBAC: viewer → editor → admin → owner",
      },
      {
        id: "2fa",
        name: "אימות דו-שלבי (2FA)",
        enabled: false,
        description: "TOTP עדיין לא מוטמע",
      },
    ];

    const enabledSecurityFeatures = securityChecklist.filter(
      (f) => f.enabled
    ).length;
    const securityScore = Math.round(
      (enabledSecurityFeatures / securityChecklist.length) * 100
    );

    return successResponse({
      users: {
        total: totalUsers,
        confirmed: confirmedUsers,
        recentSignups,
        confirmationRate:
          totalUsers > 0
            ? Math.round((confirmedUsers / totalUsers) * 100)
            : 0,
      },
      projects: {
        total: projectCount,
        totalMembers: totalMembers || 0,
        avgMembersPerProject:
          projectCount > 0
            ? Math.round((totalMembers || 0) / projectCount)
            : 0,
      },
      security: {
        score: securityScore,
        checklist: securityChecklist,
        enabledCount: enabledSecurityFeatures,
        totalCount: securityChecklist.length,
      },
      currentUser: {
        adminProjectsCount: userAdminProjects,
        userId: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
