import { NextRequest, NextResponse } from "next/server";
import { getAuthUserWithProjectAccess } from "@/lib/auth-utils";
import { getProjectFullContext, getProjectStats } from "@/lib/prisma-queries";

/**
 * GET /api/projects/[id]/context
 * Returns the full project context for AI agent consumption
 * Uses Prisma for deep JOINs and complex queries
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const projectId = params.id;

    // Auth + project membership check
    const { error: authError } = await getAuthUserWithProjectAccess(projectId);
    if (authError) return authError;

    // Fetch full context and stats in parallel using Prisma
    const [context, stats] = await Promise.all([
      getProjectFullContext(projectId),
      getProjectStats(projectId),
    ]);

    if (!context) {
      return NextResponse.json(
        { error: "פרויקט לא נמצא" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      project: {
        id: context.id,
        name: context.name,
        description: context.description,
        createdAt: context.created_at,
      },
      features: context.features.map((f) => ({
        id: f.id,
        title: f.title,
        description: f.description,
        status: f.status,
        priority: f.priority,
        progress: f.progress,
        estimatedEffort: f.estimated_effort,
        taskCount: f.tasks.length,
        prdCount: f.prds.length,
        tasks: f.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
        })),
        prds: f.prds.map((p) => ({
          id: p.id,
          name: p.name,
          type: p.prd_type,
          status: p.status,
          version: p.version,
          latestChange: p.prd_versions[0]?.change_summary,
        })),
      })),
      orphanTasks: context.tasks
        .filter((t) => !t.feature_id)
        .map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
        })),
      prds: context.prds.map((p) => ({
        id: p.id,
        name: p.name,
        type: p.prd_type,
        status: p.status,
        version: p.version,
        featureId: p.feature_id,
        versionHistory: p.prd_versions.map((v) => ({
          version: v.version,
          changeSummary: v.change_summary,
          createdAt: v.created_at,
        })),
      })),
      mindmaps: context.mindmaps.map((m) => ({
        id: m.id,
        name: m.name,
        nodeCount: m.mindmap_nodes.length,
        edgeCount: m.mindmap_edges.length,
      })),
      stats,
      memberCount: context.project_members.length,
    });
  } catch (error) {
    console.error("Error fetching project context:", error);
    return NextResponse.json(
      { error: "שגיאה בטעינת נתוני הפרויקט" },
      { status: 500 }
    );
  }
}
