// ============ Core Types ============

export type TaskStatus = "todo" | "in_progress" | "on_hold" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";
export type FeatureStatus = "planning" | "in_progress" | "completed" | "archived";
export type PrdType = "frontend" | "backend" | "database" | "general";
export type PrdStatus = "draft" | "review" | "approved" | "archived";
export type MemberRole = "viewer" | "editor" | "admin" | "owner";

// ============ Models ============

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  estimate?: string;
  featureId?: string;
  assigneeId?: string;
  assigneeName?: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Feature {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: FeatureStatus;
  priority: Priority;
  progress: number;
  tags: string[];
  estimatedEffort?: string;
  orderIndex: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Prd {
  id: string;
  projectId: string;
  featureId?: string;
  name: string;
  prdType: PrdType;
  content: string;
  version: number;
  status: PrdStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrdVersion {
  id: string;
  prdId: string;
  version: number;
  content: string;
  changeSummary?: string;
  createdBy: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  displayName?: string;
  avatarUrl?: string;
  locale: string;
  theme: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: MemberRole;
  invitedAt: string;
  acceptedAt?: string;
}

// ============ Mindmap Types ============

export interface Mindmap {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  layout: string;
  orientation: string;
  isArchived: boolean;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MindmapNode {
  id: string;
  mindmapId: string;
  parentId?: string;
  type: "primary" | "secondary" | "bridge" | "tertiary";
  title: string;
  content?: string;
  refType?: string;
  refId?: string;
  orderIndex: number;
  position?: { x: number; y: number };
  collapsed: boolean;
  metadata: Record<string, unknown>;
  path?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MindmapEdge {
  id: string;
  mindmapId: string;
  sourceNodeId: string;
  targetNodeId: string;
  type: string;
  label?: string;
  style: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// ============ API Types ============

export interface ApiResponse<T> {
  data: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: Priority;
  featureId?: string;
  search?: string;
}

export interface FeatureFilters {
  status?: FeatureStatus;
  priority?: Priority;
  search?: string;
}
