import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";
import { z } from "zod";

const updateRoleSchema = z.object({
  role: z.enum(["viewer", "editor", "admin"]),
});

interface RouteParams {
  params: { id: string; memberId: string };
}

/**
 * PATCH /api/projects/[id]/members/[memberId]
 * Update a member's role. Requires admin or owner role.
 * Cannot change own role. Cannot change owner's role.
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId, memberId } = params;

    // Must be admin or owner to change roles
    const { user, error: authError } = await getAuthUserWithProjectAccess(
      projectId,
      "admin"
    );
    if (authError) return authError;

    const body = await request.json();
    const data = updateRoleSchema.parse(body);

    const supabase = createClient();

    // Fetch the target member
    const { data: targetMember, error: fetchError } = await supabase
      .from("project_members")
      .select("id, user_id, role")
      .eq("id", memberId)
      .eq("project_id", projectId)
      .single();

    if (fetchError || !targetMember) {
      return errorResponse("חבר לא נמצא", 404);
    }

    // Cannot change owner's role
    if (targetMember.role === "owner") {
      return errorResponse("לא ניתן לשנות את תפקיד הבעלים", 403);
    }

    // Cannot change own role
    if (targetMember.user_id === user!.id) {
      return errorResponse("לא ניתן לשנות את התפקיד של עצמך", 403);
    }

    // Update the role
    const { data: updated, error: updateError } = await supabase
      .from("project_members")
      .update({ role: data.role })
      .eq("id", memberId)
      .eq("project_id", projectId)
      .select("id, user_id, role")
      .single();

    if (updateError) {
      return errorResponse(updateError.message, 500);
    }

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/projects/[id]/members/[memberId]
 * Remove a member from the project. Requires admin or owner role.
 * Cannot remove the owner. Cannot remove yourself.
 */
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id: projectId, memberId } = params;

    // Must be admin or owner to remove members
    const { user, error: authError } = await getAuthUserWithProjectAccess(
      projectId,
      "admin"
    );
    if (authError) return authError;

    const supabase = createClient();

    // Fetch the target member
    const { data: targetMember, error: fetchError } = await supabase
      .from("project_members")
      .select("id, user_id, role")
      .eq("id", memberId)
      .eq("project_id", projectId)
      .single();

    if (fetchError || !targetMember) {
      return errorResponse("חבר לא נמצא", 404);
    }

    // Cannot remove owner
    if (targetMember.role === "owner") {
      return errorResponse("לא ניתן להסיר את הבעלים מהפרויקט", 403);
    }

    // Cannot remove yourself
    if (targetMember.user_id === user!.id) {
      return errorResponse("לא ניתן להסיר את עצמך מהפרויקט", 403);
    }

    // Delete the membership
    const { error: deleteError } = await supabase
      .from("project_members")
      .delete()
      .eq("id", memberId)
      .eq("project_id", projectId);

    if (deleteError) {
      return errorResponse(deleteError.message, 500);
    }

    return successResponse({ message: "החבר הוסר בהצלחה" });
  } catch (error) {
    return handleApiError(error);
  }
}
