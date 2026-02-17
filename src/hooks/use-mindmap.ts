"use client";

import { useCallback, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MindmapNode, MindmapEdge, Mindmap } from "@/types";
import {
  type Node,
  type Edge,
  type Connection,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type NodeChange,
  type EdgeChange,
} from "reactflow";

// ============ Mappers ============

function mapDbNode(row: Record<string, unknown>): MindmapNode {
  return {
    id: row.id as string,
    mindmapId: row.mindmap_id as string,
    parentId: (row.parent_id as string) || undefined,
    type: row.type as MindmapNode["type"],
    title: row.title as string,
    content: (row.content as string) || undefined,
    refType: (row.ref_type as string) || undefined,
    refId: (row.ref_id as string) || undefined,
    orderIndex: (row.order_index as number) || 0,
    position: row.position as { x: number; y: number } | undefined,
    collapsed: (row.collapsed as boolean) || false,
    metadata: (row.metadata as Record<string, unknown>) || {},
    path: (row.path as string) || undefined,
    createdBy: row.created_by as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapDbEdge(row: Record<string, unknown>): MindmapEdge {
  return {
    id: row.id as string,
    mindmapId: row.mindmap_id as string,
    sourceNodeId: row.source_node_id as string,
    targetNodeId: row.target_node_id as string,
    type: row.type as string,
    label: (row.label as string) || undefined,
    style: (row.style as Record<string, unknown>) || {},
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

// Node type -> color theme
const nodeColors: Record<string, { bg: string; border: string; text: string }> = {
  primary: { bg: "bg-primary-100 dark:bg-primary-900/50", border: "border-primary-400 dark:border-primary-600", text: "text-primary-900 dark:text-primary-100" },
  secondary: { bg: "bg-accent-100 dark:bg-accent-900/50", border: "border-accent-400 dark:border-accent-600", text: "text-accent-900 dark:text-accent-100" },
  bridge: { bg: "bg-surface-100 dark:bg-surface-800", border: "border-surface-300 dark:border-surface-600", text: "text-surface-700 dark:text-surface-300" },
  tertiary: { bg: "bg-green-100 dark:bg-green-900/50", border: "border-green-400 dark:border-green-600", text: "text-green-900 dark:text-green-100" },
};

// Convert DB mindmap node -> ReactFlow node
function toReactFlowNode(node: MindmapNode, index: number): Node {
  const colors = nodeColors[node.type] || nodeColors.bridge;

  return {
    id: node.id,
    type: "mindmapNode",
    position: node.position || { x: (index % 5) * 280, y: Math.floor(index / 5) * 200 },
    data: {
      label: node.title,
      content: node.content,
      nodeType: node.type,
      collapsed: node.collapsed,
      metadata: node.metadata,
      colors,
    },
  };
}

// Convert DB edge -> ReactFlow edge
function toReactFlowEdge(edge: MindmapEdge): Edge {
  return {
    id: edge.id,
    source: edge.sourceNodeId,
    target: edge.targetNodeId,
    type: "smoothstep",
    label: edge.label,
    animated: edge.type === "animated",
    style: {
      stroke: "var(--color-primary-400)",
      strokeWidth: 2,
    },
    labelStyle: {
      fontFamily: "Heebo, sans-serif",
      fontSize: 12,
    },
  };
}

export function useMindmap(projectId: string | undefined) {
  const supabase = useMemo(() => createClient(), []);
  const [mindmap, setMindmap] = useState<Mindmap | null>(null);
  const [dbNodes, setDbNodes] = useState<MindmapNode[]>([]);
  const [dbEdges, setDbEdges] = useState<MindmapEdge[]>([]);
  const [rfNodes, setRfNodes] = useState<Node[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load or create mindmap for project
  const loadMindmap = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);

    try {
      // Check if a mindmap already exists for this project
      const { data: existing, error: listError } = await supabase
        .from("mindmaps")
        .select("*")
        .eq("project_id", projectId)
        .eq("is_archived", false)
        .order("created_at", { ascending: true })
        .limit(1);

      if (listError) throw new Error(listError.message);

      let mindmapData;

      if (existing && existing.length > 0) {
        mindmapData = existing[0];
      } else {
        // Auto-create a default mindmap
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("לא מחובר");

        const { data: created, error: createError } = await supabase
          .from("mindmaps")
          .insert({
            project_id: projectId,
            name: "מיינדמפ ראשי",
            description: "מפת חשיבה ראשית של הפרויקט",
            layout: "freeform",
            orientation: "auto",
            created_by: user.id,
          })
          .select()
          .single();

        if (createError) throw new Error(createError.message);
        mindmapData = created;
      }

      setMindmap(mindmapData);

      // Fetch nodes & edges
      const [nodesResult, edgesResult] = await Promise.all([
        supabase
          .from("mindmap_nodes")
          .select("*")
          .eq("mindmap_id", mindmapData.id)
          .order("order_index", { ascending: true }),
        supabase
          .from("mindmap_edges")
          .select("*")
          .eq("mindmap_id", mindmapData.id),
      ]);

      if (nodesResult.error) throw new Error(nodesResult.error.message);
      if (edgesResult.error) throw new Error(edgesResult.error.message);

      const mappedNodes = (nodesResult.data || []).map(mapDbNode);
      const mappedEdges = (edgesResult.data || []).map(mapDbEdge);

      setDbNodes(mappedNodes);
      setDbEdges(mappedEdges);
      setRfNodes(mappedNodes.map((n, i) => toReactFlowNode(n, i)));
      setRfEdges(mappedEdges.map(toReactFlowEdge));
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה בטעינת מיינדמפ");
    } finally {
      setLoading(false);
    }
  }, [projectId, supabase]);

  // ReactFlow change handlers
  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setRfNodes((nds) => applyNodeChanges(changes, nds));
    },
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setRfEdges((eds) => applyEdgeChanges(changes, eds));
    },
    []
  );

  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!mindmap) return;

      // Optimistically add edge to ReactFlow
      setRfEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            animated: false,
            style: { stroke: "var(--color-primary-400)", strokeWidth: 2 },
          },
          eds
        )
      );

      // Save to DB
      try {
        const { data: edge, error } = await supabase
          .from("mindmap_edges")
          .insert({
            mindmap_id: mindmap.id,
            source_node_id: connection.source,
            target_node_id: connection.target,
            type: "default",
            style: {},
          })
          .select()
          .single();

        if (error) throw new Error(error.message);

        // Update with real ID
        const mappedEdge = mapDbEdge(edge);
        setDbEdges((prev) => [...prev, mappedEdge]);
        setRfEdges((eds) => {
          // Remove the optimistic edge and add the real one
          const filtered = eds.filter(
            (e) => !(e.source === connection.source && e.target === connection.target && !e.id.includes("-"))
          );
          return [...filtered, toReactFlowEdge(mappedEdge)];
        });
      } catch (err) {
        console.error("Failed to save edge:", err);
      }
    },
    [mindmap, supabase]
  );

  // Save node position after drag
  const onNodeDragStop = useCallback(
    async (_event: React.MouseEvent, node: Node) => {
      try {
        await supabase
          .from("mindmap_nodes")
          .update({
            position: { x: node.position.x, y: node.position.y },
            updated_at: new Date().toISOString(),
          })
          .eq("id", node.id);
      } catch (err) {
        console.error("Failed to save node position:", err);
      }
    },
    [supabase]
  );

  // Add a new node
  const addNode = useCallback(
    async (title: string, type: MindmapNode["type"] = "secondary", position?: { x: number; y: number }) => {
      if (!mindmap) return null;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const pos = position || { x: Math.random() * 500 + 100, y: Math.random() * 400 + 100 };

      const { data: node, error } = await supabase
        .from("mindmap_nodes")
        .insert({
          mindmap_id: mindmap.id,
          type,
          title,
          position: pos,
          order_index: dbNodes.length,
          created_by: user.id,
          metadata: {},
        })
        .select()
        .single();

      if (error) {
        console.error("Failed to add node:", error);
        return null;
      }

      const mapped = mapDbNode(node);
      setDbNodes((prev) => [...prev, mapped]);
      setRfNodes((prev) => [...prev, toReactFlowNode(mapped, prev.length)]);
      return mapped;
    },
    [mindmap, supabase, dbNodes.length]
  );

  // Update node title/content
  const updateNode = useCallback(
    async (nodeId: string, updates: { title?: string; content?: string }) => {
      const { error } = await supabase
        .from("mindmap_nodes")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", nodeId);

      if (error) {
        console.error("Failed to update node:", error);
        return;
      }

      setDbNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
        )
      );
      setRfNodes((prev) =>
        prev.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  label: updates.title ?? n.data.label,
                  content: updates.content ?? n.data.content,
                },
              }
            : n
        )
      );
    },
    [supabase]
  );

  // Delete a node
  const deleteNode = useCallback(
    async (nodeId: string) => {
      // Delete edges first
      await supabase
        .from("mindmap_edges")
        .delete()
        .or(`source_node_id.eq.${nodeId},target_node_id.eq.${nodeId}`);

      await supabase
        .from("node_tags")
        .delete()
        .eq("node_id", nodeId);

      const { error } = await supabase
        .from("mindmap_nodes")
        .delete()
        .eq("id", nodeId);

      if (error) {
        console.error("Failed to delete node:", error);
        return;
      }

      setDbNodes((prev) => prev.filter((n) => n.id !== nodeId));
      setDbEdges((prev) =>
        prev.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId)
      );
      setRfNodes((prev) => prev.filter((n) => n.id !== nodeId));
      setRfEdges((prev) =>
        prev.filter((e) => e.source !== nodeId && e.target !== nodeId)
      );
    },
    [supabase]
  );

  // Delete an edge
  const deleteEdge = useCallback(
    async (edgeId: string) => {
      const { error } = await supabase
        .from("mindmap_edges")
        .delete()
        .eq("id", edgeId);

      if (error) {
        console.error("Failed to delete edge:", error);
        return;
      }

      setDbEdges((prev) => prev.filter((e) => e.id !== edgeId));
      setRfEdges((prev) => prev.filter((e) => e.id !== edgeId));
    },
    [supabase]
  );

  return {
    mindmap,
    dbNodes,
    dbEdges,
    rfNodes,
    rfEdges,
    loading,
    error,
    loadMindmap,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onNodeDragStop,
    addNode,
    updateNode,
    deleteNode,
    deleteEdge,
  };
}
