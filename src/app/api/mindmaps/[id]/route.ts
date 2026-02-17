import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser, getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/mindmaps/:id — get mindmap with all nodes & edges
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    // Require authentication
    const { error: authError } = await getAuthUser();
    if (authError) return authError;

    const { id } = await params;
    const supabase = createClient();

    // Fetch mindmap
    const { data: mindmap, error: mindmapError } = await supabase
      .from("mindmaps")
      .select("*")
      .eq("id", id)
      .single();

    if (mindmapError || !mindmap) {
      return errorResponse("מיינדמפ לא נמצא", 404);
    }

    // Fetch nodes and edges in parallel
    const [nodesResult, edgesResult] = await Promise.all([
      supabase
        .from("mindmap_nodes")
        .select("*")
        .eq("mindmap_id", id)
        .order("order_index", { ascending: true }),
      supabase
        .from("mindmap_edges")
        .select("*")
        .eq("mindmap_id", id),
    ]);

    if (nodesResult.error) {
      return errorResponse(nodesResult.error.message, 500);
    }
    if (edgesResult.error) {
      return errorResponse(edgesResult.error.message, 500);
    }

    return successResponse({
      mindmap,
      nodes: nodesResult.data,
      edges: edgesResult.data,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/mindmaps/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = createClient();

    // First, get the mindmap to know its project_id
    const { data: existing } = await supabase
      .from("mindmaps")
      .select("project_id")
      .eq("id", id)
      .single();

    if (!existing) {
      return errorResponse("מיינדמפ לא נמצא", 404);
    }

    // Auth + project access check (admin+ can delete mindmaps)
    const { error: authError } = await getAuthUserWithProjectAccess(existing.project_id, "admin");
    if (authError) return authError;

    // Soft-delete: archive
    const { error } = await supabase
      .from("mindmaps")
      .update({ is_archived: true, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
