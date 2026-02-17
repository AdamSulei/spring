import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateFeatureSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser, getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: { id: string };
}

// GET /api/features/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    // Require authentication
    const { error: authError } = await getAuthUser();
    if (authError) return authError;

    const supabase = createClient();

    const { data: feature, error } = await supabase
      .from("features")
      .select("*, tasks(id, title, status, priority), prds(id, name, prd_type, status)")
      .eq("id", params.id)
      .single();

    if (error || !feature) {
      return errorResponse("פיצ׳ר לא נמצא", 404);
    }

    return successResponse(feature);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/features/:id
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const body = await request.json();
    const data = updateFeatureSchema.parse(body);

    const supabase = createClient();

    // First, get the feature to know its project_id
    const { data: existing } = await supabase
      .from("features")
      .select("project_id")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("פיצ׳ר לא נמצא", 404);
    }

    // Auth + project access check (editor+ can update features)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "editor");
    if (authError) return authError;

    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.estimatedEffort !== undefined) updateData.estimated_effort = data.estimatedEffort;
    if (data.orderIndex !== undefined) updateData.order_index = data.orderIndex;

    const { data: feature, error } = await supabase
      .from("features")
      .update(updateData)
      .eq("id", params.id)
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(feature);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/features/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const supabase = createClient();

    // First, get the feature to know its project_id
    const { data: existing } = await supabase
      .from("features")
      .select("project_id")
      .eq("id", params.id)
      .single();

    if (!existing) {
      return errorResponse("פיצ׳ר לא נמצא", 404);
    }

    // Auth + project access check (admin+ can delete features)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "admin");
    if (authError) return authError;

    const { error } = await supabase
      .from("features")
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
