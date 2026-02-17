import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateEdgeSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: Promise<{ id: string; edgeId: string }>;
}

// PATCH /api/mindmaps/:id/edges/:edgeId
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: mindmapId, edgeId } = await params;
    const supabase = createClient();

    // Get mindmap to determine project
    const { data: mindmap } = await supabase
      .from("mindmaps")
      .select("project_id")
      .eq("id", mindmapId)
      .single();

    if (!mindmap) {
      return errorResponse("מיינדמפ לא נמצא", 404);
    }

    // Auth + project access check (editor+ can update edges)
    const { error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    const body = await request.json();
    const data = updateEdgeSchema.parse(body);

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.type !== undefined) updateData.type = data.type;
    if (data.label !== undefined) updateData.label = data.label;
    if (data.style !== undefined) updateData.style = data.style;

    const { data: edge, error } = await supabase
      .from("mindmap_edges")
      .update(updateData)
      .eq("id", edgeId)
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(edge);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/mindmaps/:id/edges/:edgeId
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id: mindmapId, edgeId } = await params;
    const supabase = createClient();

    // Get mindmap to determine project
    const { data: mindmap } = await supabase
      .from("mindmaps")
      .select("project_id")
      .eq("id", mindmapId)
      .single();

    if (!mindmap) {
      return errorResponse("מיינדמפ לא נמצא", 404);
    }

    // Auth + project access check (editor+ can delete edges)
    const { error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    const { error } = await supabase
      .from("mindmap_edges")
      .delete()
      .eq("id", edgeId);

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
