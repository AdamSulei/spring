import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateTaskSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser, getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: { id: string };
}

// GET /api/tasks/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    // Require authentication
    const { error: authError } = await getAuthUser();
    if (authError) return authError;

    const supabase = createClient();

    const { data: task, error } = await supabase
      .from("tasks")
      .select("*, features!feature_id(id, title)")
      .eq("id", params.id)
      .single();

    if (error || !task) {
      return errorResponse("משימה לא נמצאה", 404);
    }

    return successResponse(task);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/tasks/:id
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const body = await request.json();
    const data = updateTaskSchema.parse(body);

    const supabase = createClient();

    // First, get the task to know its project_id
    const { data: existing } = await supabase
      .from("tasks")
      .select("project_id")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("משימה לא נמצאה", 404);
    }

    // Auth + project access check (editor+ can update tasks)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "editor");
    if (authError) return authError;

    // Map camelCase to snake_case
    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.estimate !== undefined) updateData.estimate = data.estimate;
    if (data.featureId !== undefined) updateData.feature_id = data.featureId;
    if (data.assigneeId !== undefined) updateData.assignee_id = data.assigneeId;
    if (data.position !== undefined) updateData.position = data.position;

    const { data: task, error } = await supabase
      .from("tasks")
      .update(updateData)
      .eq("id", params.id)
      .select("*, features!feature_id(id, title)")
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(task);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/tasks/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();

    // First, get the task to know its project_id
    const { data: existing } = await supabase
      .from("tasks")
      .select("project_id")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("משימה לא נמצאה", 404);
    }

    // Auth + project access check (editor+ can delete tasks)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "editor");
    if (authError) return authError;

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", params.id);

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
