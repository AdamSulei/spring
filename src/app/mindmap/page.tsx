"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Panel,
  useReactFlow,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  Plus,
  Loader2,
  Download,
  Maximize,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MindmapNodeType } from "@/components/mindmap/mindmap-node";
import { NodeDialog } from "@/components/mindmap/node-dialog";
import { useMindmap } from "@/hooks/use-mindmap";
import { useProject } from "@/hooks/use-project";
import type { MindmapNode } from "@/types";

function MindmapCanvas() {
  const { project } = useProject();
  const {
    mindmap,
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
  } = useMindmap(project?.id);

  const { fitView } = useReactFlow();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingNodeData, setEditingNodeData] = useState<{
    title: string;
    content?: string;
    type: MindmapNode["type"];
  } | undefined>(undefined);

  // Load mindmap on mount
  useEffect(() => {
    loadMindmap();
  }, [loadMindmap]);

  // Fit view after nodes loaded
  useEffect(() => {
    if (rfNodes.length > 0 && !loading) {
      setTimeout(() => fitView({ padding: 0.2 }), 100);
    }
  }, [rfNodes.length, loading, fitView]);

  // Handle edit node callback
  const handleEditNode = useCallback(
    (nodeId: string) => {
      const node = rfNodes.find((n) => n.id === nodeId);
      if (!node) return;
      setEditingNodeId(nodeId);
      setEditingNodeData({
        title: node.data.label,
        content: node.data.content || "",
        type: node.data.nodeType,
      });
      setDialogMode("edit");
      setDialogOpen(true);
    },
    [rfNodes]
  );

  // Handle delete node callback
  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      if (window.confirm("האם למחוק צומת זה? כל הקישורים שלו יימחקו גם.")) {
        deleteNode(nodeId);
      }
    },
    [deleteNode]
  );

  // Inject callbacks into node data
  const nodesWithCallbacks = useMemo(
    () =>
      rfNodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          onEdit: handleEditNode,
          onDelete: handleDeleteNode,
        },
      })),
    [rfNodes, handleEditNode, handleDeleteNode]
  );

  const nodeTypes = useMemo(() => ({ mindmapNode: MindmapNodeType }), []);

  const handleAddNode = () => {
    setEditingNodeId(null);
    setEditingNodeData(undefined);
    setDialogMode("create");
    setDialogOpen(true);
  };

  const handleSaveNode = async (data: {
    title: string;
    content: string;
    type: MindmapNode["type"];
  }) => {
    if (dialogMode === "create") {
      const newNode = await addNode(data.title, data.type);
      if (newNode && data.content) {
        await updateNode(newNode.id, { content: data.content });
      }
    } else if (editingNodeId) {
      await updateNode(editingNodeId, {
        title: data.title,
        content: data.content || undefined,
      });
    }
    setDialogOpen(false);
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary-500" />
          <p className="mt-3 text-sm text-surface-500">טוען מיינדמפ...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
          <Button onClick={loadMindmap} variant="outline" className="mt-4">
            <RotateCcw className="h-4 w-4 ml-2" />
            נסה שוב
          </Button>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-surface-400" />
          <p className="mt-3 text-sm text-surface-500">יש לבחור פרויקט תחילה</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)] w-full rounded-xl border border-surface-200 bg-white dark:border-surface-700 dark:bg-surface-900 overflow-hidden">
      <ReactFlow
        nodes={nodesWithCallbacks}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        nodeTypes={nodeTypes}
        fitView
        snapToGrid
        snapGrid={[20, 20]}
        minZoom={0.2}
        maxZoom={4}
        defaultEdgeOptions={{
          type: "smoothstep",
          animated: false,
          style: { stroke: "var(--color-primary-400)", strokeWidth: 2 },
        }}
        className="bg-surface-50 dark:bg-surface-950"
      >
        <Background gap={20} size={1} color="var(--color-surface-200)" />
        <Controls
          position="bottom-left"
          showFitView
          showInteractive
          className="!bg-white dark:!bg-surface-800 !border-surface-200 dark:!border-surface-700 !shadow-md !rounded-lg"
        />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => {
            switch (node.data?.nodeType) {
              case "primary":
                return "#6366f1";
              case "secondary":
                return "#8b5cf6";
              case "bridge":
                return "#94a3b8";
              case "tertiary":
                return "#22c55e";
              default:
                return "#6366f1";
            }
          }}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="!bg-white dark:!bg-surface-800 !border-surface-200 dark:!border-surface-700 !rounded-lg"
        />

        {/* Top toolbar panel */}
        <Panel position="top-right" className="flex items-center gap-2">
          <Button onClick={handleAddNode} size="sm">
            <Plus className="h-4 w-4 ml-2" />
            הוסף צומת
          </Button>
          <Button
            onClick={() => fitView({ padding: 0.2 })}
            variant="outline"
            size="icon"
            title="התאם לתצוגה"
          >
            <Maximize className="h-4 w-4" />
          </Button>
          <Button
            onClick={loadMindmap}
            variant="outline"
            size="icon"
            title="רענן"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </Panel>

        {/* Info panel */}
        <Panel position="top-left">
          <div className="rounded-lg bg-white/90 dark:bg-surface-800/90 border border-surface-200 dark:border-surface-700 shadow-sm px-3 py-2 backdrop-blur-sm">
            <h2 className="text-sm font-bold text-foreground">
              {mindmap?.name || "מיינדמפ"}
            </h2>
            <p className="text-xs text-surface-500 mt-0.5">
              {rfNodes.length} צמתים &middot; {rfEdges.length} קישורים
            </p>
          </div>
        </Panel>

        {/* Empty state */}
        {rfNodes.length === 0 && (
          <Panel position="top-center" className="mt-20">
            <div className="text-center rounded-xl bg-white/95 dark:bg-surface-800/95 border border-surface-200 dark:border-surface-700 shadow-lg p-8 backdrop-blur-sm">
              <Download className="mx-auto h-12 w-12 text-primary-300 mb-4" />
              <h3 className="text-base font-semibold text-foreground mb-2">
                המיינדמפ ריק
              </h3>
              <p className="text-sm text-surface-500 max-w-xs mb-4">
                התחל על ידי הוספת הצומת הראשון. ניתן לגרור, לחבר ולערוך צמתים.
              </p>
              <Button onClick={handleAddNode}>
                <Plus className="h-4 w-4 ml-2" />
                הוסף צומת ראשון
              </Button>
            </div>
          </Panel>
        )}
      </ReactFlow>

      {/* Node Dialog */}
      <NodeDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleSaveNode}
        initialData={editingNodeData}
        mode={dialogMode}
      />
    </div>
  );
}

export default function MindmapPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">מיינדמפ</h1>
        <p className="text-sm text-surface-500 mt-1">
          מפת החשיבה האינטראקטיבית של הפרויקט
        </p>
      </div>

      <ReactFlowProvider>
        <MindmapCanvas />
      </ReactFlowProvider>
    </div>
  );
}
