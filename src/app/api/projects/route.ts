import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createProjectSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser } from "@/lib/auth-utils";

// GET /api/projects
export async function GET() {
  try {
    const { user, error: authError } = await getAuthUser();
    if (authError) return authError;

    const supabase = createClient();

    // Get projects where the user is a member
    const { data: memberships, error: memberError } = await supabase
      .from("project_members")
      .select("project_id")
      .eq("user_id", user!.id);

    if (memberError) {
      return errorResponse(memberError.message, 500);
    }

    const projectIds = memberships?.map((m) => m.project_id) || [];

    if (projectIds.length === 0) {
      return successResponse([]);
    }

    const { data: projects, error } = await supabase
      .from("projects")
      .select("*")
      .in("id", projectIds)
      .order("created_at", { ascending: false });

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(projects);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/projects
export async function POST(request: NextRequest) {
  try {
    const { user, error: authError } = await getAuthUser();
    if (authError) return authError;

    const body = await request.json();
    const data = createProjectSchema.parse(body);

    const supabase = createClient();

    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        name: data.name,
        description: data.description || null,
        created_by: user!.id,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    // Auto-add creator as owner
    await supabase.from("project_members").insert({
      project_id: project.id,
      user_id: user!.id,
      role: "owner",
      accepted_at: new Date().toISOString(),
    });

    return successResponse(project, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
