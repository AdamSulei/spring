/**
 * Prisma Heavy Queries Layer
 * ==========================
 * This module is specifically for server-side heavy/complex queries
 * that the AI agent will use for PRD generation, analysis, etc.
 *
 * Architecture:
 * - Supabase Client → Client-side CRUD, auth, realtime
 * - Prisma (this file) → Server-side heavy queries, JOINs, transactions, AI agent
 */

import { prisma } from "./prisma";

// ============ Project Deep Analysis ============

/**
 * Get full project context for AI PRD generation
 * Includes all features, tasks, PRDs, and their relationships
 */
export async function getProjectFullContext(projectId: string) {
  return prisma.projects.findUnique({
    where: { id: projectId },
    include: {
      features: {
        include: {
          tasks: true,
          prds: {
            include: {
              prd_versions: {
                orderBy: { version: "desc" },
                take: 1,
              },
            },
          },
        },
        orderBy: { order_index: "asc" },
      },
      tasks: {
        orderBy: { position: "asc" },
      },
      prds: {
        include: {
          prd_versions: {
            orderBy: { version: "desc" },
            take: 3, // Last 3 versions for context
          },
        },
        orderBy: { updated_at: "desc" },
      },
      mindmaps: {
        include: {
          mindmap_nodes: {
            orderBy: { order_index: "asc" },
          },
          mindmap_edges: true,
        },
      },
      project_members: true,
    },
  });
}

/**
 * Get feature with all related data for AI analysis
 */
export async function getFeatureDeepContext(featureId: string) {
  return prisma.features.findUnique({
    where: { id: featureId },
    include: {
      tasks: {
        orderBy: { position: "asc" },
      },
      prds: {
        include: {
          prd_versions: {
            orderBy: { version: "desc" },
          },
        },
      },
      projects: {
        select: {
          name: true,
          description: true,
        },
      },
    },
  });
}

// ============ PRD Generation Queries ============

/**
 * Get all existing PRDs for a project to avoid duplication
 * and to provide context for new PRD generation
 */
export async function getProjectPrdsWithVersions(projectId: string) {
  return prisma.prds.findMany({
    where: { project_id: projectId },
    include: {
      prd_versions: {
        orderBy: { version: "desc" },
      },
      features: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
    },
    orderBy: { updated_at: "desc" },
  });
}

/**
 * Create a new PRD with initial version in a single transaction
 */
export async function createPrdWithVersion(data: {
  projectId: string;
  featureId?: string;
  name: string;
  prdType: string;
  content: string;
  createdBy: string;
}) {
  return prisma.$transaction(async (tx) => {
    // Create the PRD
    const prd = await tx.prds.create({
      data: {
        project_id: data.projectId,
        feature_id: data.featureId || null,
        name: data.name,
        prd_type: data.prdType,
        content: data.content,
        version: 1,
        status: "draft",
        created_by: data.createdBy,
      },
    });

    // Create the initial version
    await tx.prd_versions.create({
      data: {
        prd_id: prd.id,
        version: 1,
        content: data.content,
        change_summary: "גרסה ראשונית - נוצר על ידי סוכן AI",
        created_by: data.createdBy,
      },
    });

    return prd;
  });
}

/**
 * Update a PRD and create a new version in a single transaction
 */
export async function updatePrdWithVersion(data: {
  prdId: string;
  content: string;
  changeSummary: string;
  updatedBy: string;
}) {
  return prisma.$transaction(async (tx) => {
    // Get current PRD
    const currentPrd = await tx.prds.findUniqueOrThrow({
      where: { id: data.prdId },
    });

    const newVersion = (currentPrd.version || 1) + 1;

    // Update the PRD
    const updated = await tx.prds.update({
      where: { id: data.prdId },
      data: {
        content: data.content,
        version: newVersion,
        updated_at: new Date(),
      },
    });

    // Create a new version
    await tx.prd_versions.create({
      data: {
        prd_id: data.prdId,
        version: newVersion,
        content: data.content,
        change_summary: data.changeSummary,
        created_by: data.updatedBy,
      },
    });

    return updated;
  });
}

// ============ Analytics & Dashboard Queries ============

/**
 * Get comprehensive project statistics
 */
export async function getProjectStats(projectId: string) {
  const [
    featureStats,
    taskStats,
    prdStats,
    recentActivity,
  ] = await Promise.all([
    // Feature counts by status
    prisma.features.groupBy({
      by: ["status"],
      where: { project_id: projectId },
      _count: { id: true },
    }),

    // Task counts by status
    prisma.tasks.groupBy({
      by: ["status"],
      where: { project_id: projectId },
      _count: { id: true },
    }),

    // PRD counts by status
    prisma.prds.groupBy({
      by: ["status"],
      where: { project_id: projectId },
      _count: { id: true },
    }),

    // Recent task updates
    prisma.tasks.findMany({
      where: { project_id: projectId },
      orderBy: { updated_at: "desc" },
      take: 10,
      select: {
        id: true,
        title: true,
        status: true,
        updated_at: true,
      },
    }),
  ]);

  return {
    features: {
      byStatus: featureStats.reduce(
        (acc, item) => {
          acc[item.status || "unknown"] = item._count.id;
          return acc;
        },
        {} as Record<string, number>
      ),
      total: featureStats.reduce((sum, item) => sum + item._count.id, 0),
    },
    tasks: {
      byStatus: taskStats.reduce(
        (acc, item) => {
          acc[item.status || "unknown"] = item._count.id;
          return acc;
        },
        {} as Record<string, number>
      ),
      total: taskStats.reduce((sum, item) => sum + item._count.id, 0),
    },
    prds: {
      byStatus: prdStats.reduce(
        (acc, item) => {
          acc[item.status || "unknown"] = item._count.id;
          return acc;
        },
        {} as Record<string, number>
      ),
      total: prdStats.reduce((sum, item) => sum + item._count.id, 0),
    },
    recentActivity,
  };
}

// ============ AI Agent: Batch Operations ============

/**
 * Batch create tasks for a feature (from AI-generated task breakdown)
 */
export async function batchCreateTasks(
  tasks: Array<{
    projectId: string;
    featureId?: string;
    title: string;
    description?: string;
    priority?: string;
    estimate?: string;
    createdBy: string;
  }>
) {
  return prisma.$transaction(
    tasks.map((task, index) =>
      prisma.tasks.create({
        data: {
          project_id: task.projectId,
          feature_id: task.featureId || null,
          title: task.title,
          description: task.description || null,
          status: "todo",
          priority: task.priority || "medium",
          estimate: task.estimate || null,
          position: index,
          created_by: task.createdBy,
        },
      })
    )
  );
}

/**
 * Batch create features with their related tasks in a transaction
 */
export async function batchCreateFeaturesWithTasks(
  projectId: string,
  createdBy: string,
  features: Array<{
    title: string;
    description?: string;
    priority?: string;
    estimatedEffort?: string;
    tasks?: Array<{
      title: string;
      description?: string;
      priority?: string;
      estimate?: string;
    }>;
  }>
) {
  return prisma.$transaction(async (tx) => {
    const results = [];

    for (let i = 0; i < features.length; i++) {
      const f = features[i];

      // Create feature
      const feature = await tx.features.create({
        data: {
          project_id: projectId,
          title: f.title,
          description: f.description || null,
          status: "planning",
          priority: f.priority || "medium",
          estimated_effort: f.estimatedEffort || null,
          order_index: i,
          created_by: createdBy,
        },
      });

      // Create related tasks
      if (f.tasks && f.tasks.length > 0) {
        await Promise.all(
          f.tasks.map((task, idx) =>
            tx.tasks.create({
              data: {
                project_id: projectId,
                feature_id: feature.id,
                title: task.title,
                description: task.description || null,
                status: "todo",
                priority: task.priority || "medium",
                estimate: task.estimate || null,
                position: idx,
                created_by: createdBy,
              },
            })
          )
        );
      }

      results.push(feature);
    }

    return results;
  });
}

// ============ Mindmap Service Layer ============

/**
 * Create a mindmap with initial root node in a single transaction
 */
export async function createMindmapWithRootNode(data: {
  projectId: string;
  name: string;
  description?: string;
  createdBy: string;
}) {
  return prisma.$transaction(async (tx) => {
    const mindmap = await tx.mindmaps.create({
      data: {
        project_id: data.projectId,
        name: data.name,
        description: data.description || null,
        created_by: data.createdBy,
      },
    });

    // Create root node
    await tx.mindmap_nodes.create({
      data: {
        mindmap_id: mindmap.id,
        type: "primary",
        title: data.name,
        content: data.description || null,
        order_index: 0,
        position: JSON.stringify({ x: 400, y: 300 }),
        created_by: data.createdBy,
      },
    });

    return mindmap;
  });
}

/**
 * Delete a mindmap node and cascade to children and edges
 * (DB handles cascade via FK, but we do it explicitly for business logic)
 */
export async function deleteMindmapNodeWithCascade(nodeId: string) {
  return prisma.$transaction(async (tx) => {
    // Get all child nodes recursively
    const node = await tx.mindmap_nodes.findUniqueOrThrow({
      where: { id: nodeId },
      select: { id: true, mindmap_id: true },
    });

    // Find all descendant node IDs
    const descendants = await tx.mindmap_nodes.findMany({
      where: { parent_id: nodeId },
      select: { id: true },
    });

    const allNodeIds = [nodeId, ...descendants.map((d) => d.id)];

    // Delete edges connected to these nodes
    await tx.mindmap_edges.deleteMany({
      where: {
        OR: [
          { source_node_id: { in: allNodeIds } },
          { target_node_id: { in: allNodeIds } },
        ],
      },
    });

    // Delete tags for these nodes
    await tx.node_tags.deleteMany({
      where: { node_id: { in: allNodeIds } },
    });

    // Delete child nodes first, then the parent
    if (descendants.length > 0) {
      await tx.mindmap_nodes.deleteMany({
        where: { id: { in: descendants.map((d) => d.id) } },
      });
    }

    // Delete the target node
    await tx.mindmap_nodes.delete({
      where: { id: nodeId },
    });

    return { deletedNodeIds: allNodeIds, mindmapId: node.mindmap_id };
  });
}

/**
 * Business rule: Check if a feature can be safely deleted
 * (no active tasks in progress)
 */
export async function canDeleteFeature(featureId: string): Promise<{
  canDelete: boolean;
  reason?: string;
  activeTaskCount?: number;
}> {
  const activeTasks = await prisma.tasks.count({
    where: {
      feature_id: featureId,
      status: { in: ["in_progress"] },
    },
  });

  if (activeTasks > 0) {
    return {
      canDelete: false,
      reason: `לא ניתן למחוק פיצ'ר עם ${activeTasks} משימות פעילות`,
      activeTaskCount: activeTasks,
    };
  }

  return { canDelete: true };
}

/**
 * Delete a feature and reassign orphaned tasks/PRDs in a transaction
 */
export async function deleteFeatureWithCleanup(featureId: string) {
  return prisma.$transaction(async (tx) => {
    // Unlink tasks from this feature (set feature_id to null)
    await tx.tasks.updateMany({
      where: { feature_id: featureId },
      data: { feature_id: null },
    });

    // Unlink PRDs from this feature
    await tx.prds.updateMany({
      where: { feature_id: featureId },
      data: { feature_id: null },
    });

    // Delete the feature
    const deleted = await tx.features.delete({
      where: { id: featureId },
    });

    return deleted;
  });
}

// ============ Search & Cross-Reference ============

/**
 * Full-text search across PRDs, features, and tasks
 */
export async function searchProjectContent(
  projectId: string,
  searchTerm: string
) {
  const [matchingPrds, matchingFeatures, matchingTasks] = await Promise.all([
    prisma.prds.findMany({
      where: {
        project_id: projectId,
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { content: { contains: searchTerm, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        prd_type: true,
        status: true,
        feature_id: true,
      },
    }),

    prisma.features.findMany({
      where: {
        project_id: projectId,
        OR: [
          { title: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
      },
    }),

    prisma.tasks.findMany({
      where: {
        project_id: projectId,
        OR: [
          { title: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        feature_id: true,
      },
    }),
  ]);

  return {
    prds: matchingPrds,
    features: matchingFeatures,
    tasks: matchingTasks,
    totalResults:
      matchingPrds.length + matchingFeatures.length + matchingTasks.length,
  };
}
