import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils";
import { getAuthUser } from "@/lib/auth-utils";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const inviteSchema = z.object({
  projectId: z.string().uuid(),
  email: z.string().email("אימייל לא תקין"),
  role: z.enum(["viewer", "editor", "admin"]).default("editor"),
});

// POST /api/invitations - Invite a user to a project by email
export async function POST(request: NextRequest) {
  try {
    // Rate limiting - 10 invitations per 15 minutes
    const ip = getClientIp(request);
    const rl = checkRateLimit(`invite:${ip}`, { maxRequests: 10, windowSeconds: 15 * 60 });
    if (!rl.success) {
      return errorResponse("יותר מדי בקשות הזמנה. נסה שוב מאוחר יותר.", 429);
    }

    const { user, error: authError } = await getAuthUser();
    if (authError) return authError;

    const body = await request.json();
    const data = inviteSchema.parse(body);
    const supabase = createClient();

    // Check if inviter has admin/owner role in the project
    const { data: membership } = await supabase
      .from("project_members")
      .select("role")
      .eq("project_id", data.projectId)
      .eq("user_id", user!.id)
      .single();

    if (!membership || !["admin", "owner"].includes(membership.role)) {
      return errorResponse("אין לך הרשאה להזמין משתמשים", 403);
    }

    // Find the target user by email
    const { data: targetUserId, error: lookupError } = await supabase
      .rpc("get_user_id_by_email", { email_input: data.email });

    if (lookupError || !targetUserId) {
      return errorResponse("משתמש עם אימייל זה לא נמצא במערכת", 404);
    }

    // Check if already a member
    const { data: existing } = await supabase
      .from("project_members")
      .select("id")
      .eq("project_id", data.projectId)
      .eq("user_id", targetUserId)
      .single();

    if (existing) {
      return errorResponse("המשתמש כבר חבר בפרויקט", 409);
    }

    // Add as project member
    const { data: member, error: insertError } = await supabase
      .from("project_members")
      .insert({
        project_id: data.projectId,
        user_id: targetUserId,
        role: data.role,
        invited_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      return errorResponse(insertError.message, 500);
    }

    return successResponse({ message: "המשתמש הוזמן בהצלחה", member }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
