import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createTaskSchema, taskFilterSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

// GET /api/tasks?projectId=...&status=...&priority=...&featureId=...&search=...&page=1&pageSize=20
export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const filters = taskFilterSchema.parse(searchParams);

    // Auth + project access check
    const { error: authError } = await getAuthUserWithProjectAccess(filters.projectId);
    if (authError) return authError;

    const supabase = createClient();

    let query = supabase
      .from("tasks")
      .select("*, features!feature_id(id, title)", { count: "exact" })
      .eq("project_id", filters.projectId)
      .order("position", { ascending: true })
      .range(
        (filters.page - 1) * filters.pageSize,
        filters.page * filters.pageSize - 1
      );

    if (filters.status) query = query.eq("status", filters.status);
    if (filters.priority) query = query.eq("priority", filters.priority);
    if (filters.featureId) query = query.eq("feature_id", filters.featureId);
    if (filters.search) query = query.ilike("title", `%${filters.search}%`);

    const { data: tasks, count, error } = await query;

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({
      data: tasks,
      total: count ?? 0,
      page: filters.page,
      pageSize: filters.pageSize,
      hasMore: filters.page * filters.pageSize < (count ?? 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/tasks
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createTaskSchema.parse(body);

    // Auth + project access check (editor+ can create tasks)
    const { user, error: authError } = await getAuthUserWithProjectAccess(data.projectId, "editor");
    if (authError) return authError;

    const supabase = createClient();

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        project_id: data.projectId,
        feature_id: data.featureId || null,
        assignee_id: data.assigneeId || null,
        title: data.title,
        description: data.description || null,
        status: data.status,
        priority: data.priority,
        estimate: data.estimate || null,
        position: data.position,
        created_by: user!.id,
      })
      .select("*, features!feature_id(id, title)")
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
