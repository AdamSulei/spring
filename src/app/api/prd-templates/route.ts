import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser, getAuthUserWithProjectAccess } from "@/lib/auth-utils";

// GET /api/prd-templates?projectId=...
export async function GET(request: NextRequest) {
  try {
    // Require authentication
    const { error: authError } = await getAuthUser();
    if (authError) return authError;

    const projectId = request.nextUrl.searchParams.get("projectId");
    const supabase = createClient();

    // If projectId provided, verify access
    if (projectId) {
      const { error: accessError } = await getAuthUserWithProjectAccess(projectId);
      if (accessError) return accessError;
    }

    // Get global templates + project-specific templates
    let query = supabase
      .from("prd_templates")
      .select("*")
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.or(`is_global.eq.true,project_id.eq.${projectId}`);
    } else {
      query = query.eq("is_global", true);
    }

    const { data, error } = await query;

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/prd-templates
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, prdType, content, projectId } = body;

    if (!name || !content) {
      return errorResponse("שם ותוכן נדרשים", 400);
    }

    // Auth + project access check if project-specific template
    let userId: string;
    if (projectId) {
      const { user, error: authError } = await getAuthUserWithProjectAccess(projectId, "editor");
      if (authError) return authError;
      userId = user!.id;
    } else {
      const { user, error: authError } = await getAuthUser();
      if (authError) return authError;
      userId = user!.id;
    }

    const supabase = createClient();

    const { data, error } = await supabase
      .from("prd_templates")
      .insert({
        name,
        description: description || null,
        prd_type: prdType || "general",
        content,
        project_id: projectId || null,
        is_global: false,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(data, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
