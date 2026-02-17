import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createEdgeSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST /api/mindmaps/:id/edges
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: mindmapId } = await params;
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

    // Auth + project access check (editor+ can create edges)
    const { error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    const body = await request.json();
    const data = createEdgeSchema.parse({ ...body, mindmapId });

    const { data: edge, error } = await supabase
      .from("mindmap_edges")
      .insert({
        mindmap_id: data.mindmapId,
        source_node_id: data.sourceNodeId,
        target_node_id: data.targetNodeId,
        type: data.type,
        label: data.label || null,
        style: data.style,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(edge, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
