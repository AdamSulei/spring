import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createMindmapSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

// GET /api/mindmaps?projectId=...
export async function GET(request: NextRequest) {
  try {
    const projectId = request.nextUrl.searchParams.get("projectId");
    if (!projectId) {
      return errorResponse("projectId נדרש", 400);
    }

    // Auth + project access check
    const { error: authError } = await getAuthUserWithProjectAccess(projectId);
    if (authError) return authError;

    const supabase = createClient();
    const { data: mindmaps, error } = await supabase
      .from("mindmaps")
      .select("*")
      .eq("project_id", projectId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false });

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(mindmaps);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/mindmaps
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createMindmapSchema.parse(body);

    // Auth + project access check (editor+ can create mindmaps)
    const { user, error: authError } = await getAuthUserWithProjectAccess(data.projectId, "editor");
    if (authError) return authError;

    const supabase = createClient();

    const { data: mindmap, error } = await supabase
      .from("mindmaps")
      .insert({
        project_id: data.projectId,
        name: data.name,
        description: data.description || null,
        layout: data.layout,
        orientation: data.orientation,
        created_by: user!.id,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(mindmap, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
