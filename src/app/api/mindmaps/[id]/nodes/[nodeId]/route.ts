import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateNodeSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

interface RouteParams {
  params: Promise<{ id: string; nodeId: string }>;
}

// PATCH /api/mindmaps/:id/nodes/:nodeId
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: mindmapId, nodeId } = await params;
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

    // Auth + project access check (editor+ can update nodes)
    const { error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    const body = await request.json();
    const data = updateNodeSchema.parse(body);

    // Build update object (snake_case)
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.title !== undefined) updateData.title = data.title;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.parentId !== undefined) updateData.parent_id = data.parentId;
    if (data.position !== undefined) updateData.position = data.position;
    if (data.collapsed !== undefined) updateData.collapsed = data.collapsed;
    if (data.orderIndex !== undefined) updateData.order_index = data.orderIndex;
    if (data.metadata !== undefined) updateData.metadata = data.metadata;

    const { data: node, error } = await supabase
      .from("mindmap_nodes")
      .update(updateData)
      .eq("id", nodeId)
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(node);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/mindmaps/:id/nodes/:nodeId
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id: mindmapId, nodeId } = await params;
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

    // Auth + project access check (editor+ can delete nodes)
    const { error: authError } = await getAuthUserWithProjectAccess(mindmap.project_id, "editor");
    if (authError) return authError;

    // Delete associated edges first
    await supabase
      .from("mindmap_edges")
      .delete()
      .or(`source_node_id.eq.${nodeId},target_node_id.eq.${nodeId}`);

    // Delete associated tags
    await supabase
      .from("node_tags")
      .delete()
      .eq("node_id", nodeId);

    // Delete the node
    const { error } = await supabase
      .from("mindmap_nodes")
      .delete()
      .eq("id", nodeId);

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
