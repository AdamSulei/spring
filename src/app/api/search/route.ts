import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rate-limit";

// GET /api/search?q=...&projectId=...
export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const ip = getClientIp(request);
    const rl = checkRateLimit(`search:${ip}`, RATE_LIMITS.search);
    if (!rl.success) {
      return errorResponse("יותר מדי בקשות. נסה שוב בעוד מספר דקות.", 429);
    }

    const q = request.nextUrl.searchParams.get("q") || "";
    const projectId = request.nextUrl.searchParams.get("projectId");

    if (!q || q.length < 2) {
      return successResponse({ tasks: [], features: [], prds: [] });
    }

    if (!projectId) {
      return errorResponse("projectId is required", 400);
    }

    // Auth + project access check
    const { error: authError } = await getAuthUserWithProjectAccess(projectId);
    if (authError) return authError;

    const supabase = createClient();
    const searchPattern = `%${q}%`;

    // Search tasks, features, and PRDs in parallel
    const [tasksRes, featuresRes, prdsRes] = await Promise.all([
      supabase
        .from("tasks")
        .select("id, title, status, priority")
        .eq("project_id", projectId)
        .ilike("title", searchPattern)
        .limit(5),
      supabase
        .from("features")
        .select("id, title, status, priority")
        .eq("project_id", projectId)
        .ilike("title", searchPattern)
        .limit(5),
      supabase
        .from("prds")
        .select("id, name, status, prd_type")
        .eq("project_id", projectId)
        .ilike("name", searchPattern)
        .limit(5),
    ]);

    return successResponse({
      tasks: tasksRes.data || [],
      features: featuresRes.data || [],
      prds: prdsRes.data || [],
    });
  } catch (error) {
    return handleApiError(error);
  }
}
