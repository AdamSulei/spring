import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createFeatureSchema, featureFilterSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

// GET /api/features?projectId=...&status=...&priority=...&search=...
export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const filters = featureFilterSchema.parse(searchParams);

    // Auth + project access check
    const { error: authError } = await getAuthUserWithProjectAccess(filters.projectId);
    if (authError) return authError;

    const supabase = createClient();

    let query = supabase
      .from("features")
      .select("*", { count: "exact" })
      .eq("project_id", filters.projectId)
      .order("order_index", { ascending: true })
      .range(
        (filters.page - 1) * filters.pageSize,
        filters.page * filters.pageSize - 1
      );

    if (filters.status) query = query.eq("status", filters.status);
    if (filters.priority) query = query.eq("priority", filters.priority);
    if (filters.search) query = query.ilike("title", `%${filters.search}%`);

    const { data: features, count, error } = await query;

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({
      data: features,
      total: count ?? 0,
      page: filters.page,
      pageSize: filters.pageSize,
      hasMore: filters.page * filters.pageSize < (count ?? 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/features
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createFeatureSchema.parse(body);

    // Auth + project access check (editor+ can create features)
    const { user, error: authError } = await getAuthUserWithProjectAccess(data.projectId, "editor");
    if (authError) return authError;

    const supabase = createClient();

    const { data: feature, error } = await supabase
      .from("features")
      .insert({
        project_id: data.projectId,
        title: data.title,
        description: data.description || null,
        status: data.status,
        priority: data.priority,
        tags: data.tags,
        estimated_effort: data.estimatedEffort || null,
        created_by: user!.id,
      })
      .select()
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(feature, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
