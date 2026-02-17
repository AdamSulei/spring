import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

/**
 * GET /api/projects/[id]/members
 * List project members with optional search and role filter.
 * Requires at least "viewer" role.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = params.id;
    const { error: authError } = await getAuthUserWithProjectAccess(projectId, "viewer");
    if (authError) return authError;

    const { searchParams } = request.nextUrl;
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const roleFilter = searchParams.get("role") || "";

    const supabase = createClient();

    // Build query for project members
    let query = supabase
      .from("project_members")
      .select("id, user_id, role, invited_at, accepted_at")
      .eq("project_id", projectId)
      .order("invited_at", { ascending: true });

    // Filter by role if provided
    if (roleFilter && ["owner", "admin", "editor", "viewer"].includes(roleFilter)) {
      query = query.eq("role", roleFilter);
    }

    const { data: members, error: membersError } = await query;

    if (membersError) {
      return errorResponse(membersError.message, 500);
    }

    if (!members || members.length === 0) {
      return successResponse([]);
    }

    // Fetch profiles for all members
    const userIds = members.map((m) => m.user_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name, avatar_url")
      .in("id", userIds);

    // Fetch auth emails via admin helper if needed
    // For now, we rely on profiles + user metadata
    // Enrich members with profile data
    const enriched = members.map((m) => {
      const profile = profiles?.find((p) => p.id === m.user_id);
      return {
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        invited_at: m.invited_at,
        accepted_at: m.accepted_at,
        display_name: profile?.display_name || null,
        avatar_url: profile?.avatar_url || null,
      };
    });

    // Apply search filter on display_name (client-side since we can't JOIN in Supabase easily)
    let filtered = enriched;
    if (search) {
      filtered = enriched.filter(
        (m) =>
          m.display_name?.toLowerCase().includes(search) ||
          m.user_id.toLowerCase().includes(search)
      );
    }

    return successResponse(filtered);
  } catch (error) {
    return handleApiError(error);
  }
}
