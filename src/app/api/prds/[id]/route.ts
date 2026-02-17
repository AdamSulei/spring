import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updatePrdSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser, getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: { id: string };
}

// GET /api/prds/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    // Require authentication
    const { error: authError } = await getAuthUser();
    if (authError) return authError;

    const supabase = createClient();

    const { data: prd, error } = await supabase
      .from("prds")
      .select("*, features!feature_id(id, title)")
      .eq("id", params.id)
      .single();

    if (error || !prd) {
      return errorResponse("PRD לא נמצא", 404);
    }

    return successResponse(prd);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/prds/:id
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const body = await request.json();
    const data = updatePrdSchema.parse(body);

    const supabase = createClient();

    // First, get the PRD to know its project_id
    const { data: existing } = await supabase
      .from("prds")
      .select("project_id, version")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("PRD לא נמצא", 404);
    }

    // Auth + project access check (editor+ can update PRDs)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "editor");
    if (authError) return authError;

    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.prdType !== undefined) updateData.prd_type = data.prdType;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.featureId !== undefined) updateData.feature_id = data.featureId;

    // Auto-increment version when content changes
    if (data.content !== undefined) {
      updateData.version = (existing.version || 1) + 1;
    }

    const { data: prd, error } = await supabase
      .from("prds")
      .update(updateData)
      .eq("id", params.id)
      .select("*, features!feature_id(id, title)")
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(prd);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/prds/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();

    // First, get the PRD to know its project_id
    const { data: existing } = await supabase
      .from("prds")
      .select("project_id")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("PRD לא נמצא", 404);
    }

    // Auth + project access check (admin+ can delete PRDs)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "admin");
    if (authError) return authError;

    const { error } = await supabase
      .from("prds")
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
