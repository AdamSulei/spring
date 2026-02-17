import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createNodeSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// POST /api/mindmaps/:id/nodes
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

    // Auth + project access check (editor+ can create nodes)
    const { user, error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    const body = await request.json();
    const data = createNodeSchema.parse({ ...body, mindmapId });

    const { data: node, error } = await supabase
      .from("mindmap_nodes")
      .insert({
        mindmap_id: data.mindmapId,
        parent_id: data.parentId || null,
        type: data.type,
        title: data.title,
        content: data.content || null,
        ref_type: data.refType || null,
        ref_id: data.refId || null,
        order_index: data.orderIndex,
        position: data.position || null,
        collapsed: data.collapsed,
        metadata: data.metadata,
        created_by: user!.id,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(node, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
