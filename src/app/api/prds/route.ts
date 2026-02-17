import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createPrdSchema, prdFilterSchema } from "@/lib/validations";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";

// GET /api/prds?projectId=...&prdType=...&status=...&featureId=...&search=...
export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const filters = prdFilterSchema.parse(searchParams);

    // Auth + project access check
    const { error: authError } = await getAuthUserWithProjectAccess(filters.projectId);
    if (authError) return authError;

    const supabase = createClient();

    let query = supabase
      .from("prds")
      .select("*, features!feature_id(id, title)", { count: "exact" })
      .eq("project_id", filters.projectId)
      .order("updated_at", { ascending: false })
      .range(
        (filters.page - 1) * filters.pageSize,
        filters.page * filters.pageSize - 1
      );

    if (filters.prdType) query = query.eq("prd_type", filters.prdType);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.featureId) query = query.eq("feature_id", filters.featureId);
    if (filters.search) query = query.ilike("name", `%${filters.search}%`);

    const { data: prds, count, error } = await query;

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse({
      data: prds,
      total: count ?? 0,
      page: filters.page,
      pageSize: filters.pageSize,
      hasMore: filters.page * filters.pageSize < (count ?? 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/prds
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = createPrdSchema.parse(body);

    // Auth + project access check (editor+ can create PRDs)
    const { user, error: authError } = await getAuthUserWithProjectAccess(data.projectId, "editor");
    if (authError) return authError;

    const supabase = createClient();

    const { data: prd, error } = await supabase
      .from("prds")
      .insert({
        project_id: data.projectId,
        feature_id: data.featureId || null,
        name: data.name,
        prd_type: data.prdType,
        content: data.content,
        status: data.status,
        created_by: user!.id,
      })
      .select("*, features!feature_id(id, title)")
      .single();

    if (error) {
      return errorResponse(error.message, 500);
    }

    return successResponse(prd, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
