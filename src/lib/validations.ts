import { z } from "zod";

// ============ Task Schemas ============

export const taskStatusSchema = z.enum(["todo", "in_progress", "on_hold", "done"]);
export const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);

export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  featureId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().optional(),
  title: z.string().min(1, "כותרת נדרשת").max(300),
  description: z.string().optional(),
  status: taskStatusSchema.default("todo"),
  priority: prioritySchema.default("medium"),
  estimate: z.string().max(20).optional(),
  position: z.number().int().default(0),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  description: z.string().optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  estimate: z.string().max(20).optional(),
  featureId: z.string().uuid().nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  position: z.number().int().optional(),
});

// ============ Feature Schemas ============

export const featureStatusSchema = z.enum(["planning", "in_progress", "completed", "archived"]);

export const createFeatureSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1, "שם פיצ'ר נדרש").max(200),
  description: z.string().optional(),
  status: featureStatusSchema.default("planning"),
  priority: prioritySchema.default("medium"),
  tags: z.array(z.string()).default([]),
  estimatedEffort: z.string().max(20).optional(),
});

export const updateFeatureSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  status: featureStatusSchema.optional(),
  priority: prioritySchema.optional(),
  tags: z.array(z.string()).optional(),
  estimatedEffort: z.string().max(20).optional(),
  orderIndex: z.number().int().optional(),
});

// ============ Project Schemas ============

export const createProjectSchema = z.object({
  name: z.string().min(1, "שם פרויקט נדרש").max(200),
  description: z.string().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
});

// ============ PRD Schemas ============

export const prdTypeSchema = z.enum(["frontend", "backend", "database", "general"]);
export const prdStatusSchema = z.enum(["draft", "review", "approved", "archived"]);

export const createPrdSchema = z.object({
  projectId: z.string().uuid(),
  featureId: z.string().uuid().optional(),
  name: z.string().min(1, "שם PRD נדרש").max(300),
  prdType: prdTypeSchema.default("general"),
  content: z.string().min(1, "תוכן נדרש"),
  status: prdStatusSchema.default("draft"),
});

export const updatePrdSchema = z.object({
  name: z.string().min(1).max(300).optional(),
  prdType: prdTypeSchema.optional(),
  content: z.string().optional(),
  status: prdStatusSchema.optional(),
  featureId: z.string().uuid().nullable().optional(),
});

// ============ Query Schemas ============

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const taskFilterSchema = paginationSchema.extend({
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  featureId: z.string().uuid().optional(),
  search: z.string().optional(),
  projectId: z.string().uuid(),
});

export const featureFilterSchema = paginationSchema.extend({
  status: featureStatusSchema.optional(),
  priority: prioritySchema.optional(),
  search: z.string().optional(),
  projectId: z.string().uuid(),
});

export const prdFilterSchema = paginationSchema.extend({
  prdType: prdTypeSchema.optional(),
  status: prdStatusSchema.optional(),
  featureId: z.string().uuid().optional(),
  search: z.string().optional(),
  projectId: z.string().uuid(),
});

// ============ Mindmap Schemas ============

export const mindmapNodeTypeSchema = z.enum(["primary", "secondary", "bridge", "tertiary"]);

export const createMindmapSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1, "שם מיינדמפ נדרש").max(200),
  description: z.string().optional(),
  layout: z.string().default("freeform"),
  orientation: z.string().default("auto"),
});

export const createNodeSchema = z.object({
  mindmapId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  type: mindmapNodeTypeSchema,
  title: z.string().min(1, "כותרת נדרשת").max(300),
  content: z.string().optional(),
  refType: z.string().optional(),
  refId: z.string().uuid().optional(),
  orderIndex: z.number().int().default(0),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  collapsed: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const updateNodeSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  content: z.string().nullable().optional(),
  type: mindmapNodeTypeSchema.optional(),
  parentId: z.string().uuid().nullable().optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  collapsed: z.boolean().optional(),
  orderIndex: z.number().int().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const createEdgeSchema = z.object({
  mindmapId: z.string().uuid(),
  sourceNodeId: z.string().uuid(),
  targetNodeId: z.string().uuid(),
  type: z.string().default("default"),
  label: z.string().optional(),
  style: z.record(z.string(), z.unknown()).default({}),
});

export const updateEdgeSchema = z.object({
  type: z.string().optional(),
  label: z.string().nullable().optional(),
  style: z.record(z.string(), z.unknown()).optional(),
});
