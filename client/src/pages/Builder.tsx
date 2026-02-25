import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow
} from 'reactflow';
import { Sidebar } from '@/components/layout/Sidebar';
import { Palette } from '@/components/layout/Palette';
import { PropertiesPanel } from '@/components/layout/PropertiesPanel';
import useFlowStore from '@/components/flow/store';
import {
  SendMessageNode, QuestionNode, ListNode, ButtonsNode, ConditionNode,
  AIAssistNode, SubscribeNode, UnsubscribeNode, UpdateAttributeNode,
  SetTagsNode, AssignTeamNode, AssignUserNode, TriggerChatbotNode,
  UpdateChatStatusNode, TemplateNode, TimeDelayNode, WhatsAppFlowsNode,
  WebhookNode, GoogleSpreadsheetNode, SetsNode, ProductNode, TriggerWhatsAppFlowNode,
  LLMNode, KeywordTriggerNode
} from '@/components/flow/CustomNodes';
import CustomEdge from '@/components/flow/CustomEdge';
import { Undo, Redo, Save, ChevronLeft, PlayCircle, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useFlow, useUpdateFlow } from '@/hooks/use-flows';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { useLocation } from "wouter";
import { TestChatPanel } from '@/components/flow/TestChatPanel';

const nodeTypes = {
  sendMessage: SendMessageNode,
  question: QuestionNode,
  buttons: ButtonsNode,
  list: ListNode,
  condition: ConditionNode,
  aiAssist: AIAssistNode,
  subscribe: SubscribeNode,
  unsubscribe: UnsubscribeNode,
  updateAttribute: UpdateAttributeNode,
  setTags: SetTagsNode,
  assignTeam: AssignTeamNode,
  assignUser: AssignUserNode,
  triggerChatbot: TriggerChatbotNode,
  updateChatStatus: UpdateChatStatusNode,
  template: TemplateNode,
  timeDelay: TimeDelayNode,
  whatsappFlows: WhatsAppFlowsNode,
  webhook: WebhookNode,
  googleSpreadsheet: GoogleSpreadsheetNode,
  sets: SetsNode,
  product: ProductNode,
  triggerWhatsAppFlow: TriggerWhatsAppFlowNode,
  llm: LLMNode,
  keywordTrigger: KeywordTriggerNode
};

const edgeTypes = {
  custom: CustomEdge,
};

function FlowBuilder() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [location, setLocation] = useLocation();

  // Get flowId from URL search params
  const searchParams = new URLSearchParams(window.location.search);
  const flowId = searchParams.get('flowId');

  const {
    nodes, edges, onNodesChange, onEdgesChange, onConnect,
    setNodes, setEdges, addNode, setSelectedNode, selectedNode
  } = useFlowStore();

  const [isTestPanelOpen, setIsTestPanelOpen] = useState(false);
  const [currentFlowId, setCurrentFlowId] = useState<string | null>(null);

  // Data Fetching
  const { data: flow, isLoading: isFlowLoading } = useFlow(flowId || "");
  const { mutate: updateFlow, isPending: isSaving } = useUpdateFlow();
  const { toast } = useToast();

  // Redirect if no flowId
  useEffect(() => {
    if (!flowId) {
      setLocation('/flows');
    }
  }, [flowId, setLocation]);

  // Initialize Flow
  useEffect(() => {
    if (flowId && flow) {
      setCurrentFlowId(flow.id);
      setNodes(flow.nodes || []);
      setEdges(flow.edges || []);
    }
  }, [flowId, flow, setNodes, setEdges]);

  // Undo/Redo
  const { undo, redo, pastStates, futureStates } = useFlowStore.temporal.getState();

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'z') {
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
    }
  }, [undo, redo]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowWrapper.current) return;

      const type = event.dataTransfer.getData('application/reactflow');
      if (typeof type === 'undefined' || !type) return;

      // Calculate position
      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = {
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      };

      const newNode = {
        id: uuidv4(),
        type,
        position,
        data: { label: `${type} node` },
      };

      addNode(newNode);
    },
    [addNode]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: any) => {
    setSelectedNode(node);
  }, [setSelectedNode]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const handleSave = () => {
    if (currentFlowId) {
      updateFlow(
        { id: currentFlowId, nodes, edges },
        {
          onSuccess: () => {
            toast({ title: "Saved", description: "Flow saved successfully." });
          },
          onError: () => {
            toast({ title: "Error", description: "Failed to save flow.", variant: "destructive" });
          }
        }
      );
    } else {
      toast({ title: "Error", description: "No flow selected to save", variant: "destructive" });
    }
  };

  const onNodesDelete = useCallback((deletedNodes: any[]) => {
    // Post-delete callback — can be used for cleanup or analytics
  }, []);

  if (isFlowLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50 text-slate-500 gap-2">
        <Loader2 className="animate-spin w-5 h-5" /> Loading builder...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F3F4F6]">
      <Sidebar />
      <Palette />

      <div className="flex-1 flex flex-col h-full relative" ref={reactFlowWrapper}>

        {/* Top Header Overlay */}
        <div className="absolute top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-border z-10 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-slate-500" onClick={() => setLocation('/flows')}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-semibold text-slate-900 leading-tight">
                {flow ? flow.name : "Loading..."}
              </h1>
              <p className="text-xs text-green-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 block"></span>
                Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg mr-2">
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white shadow-sm" onClick={() => undo()} disabled={pastStates.length === 0}>
                <Undo className="w-4 h-4 text-slate-600" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white shadow-sm" onClick={() => redo()} disabled={futureStates.length === 0}>
                <Redo className="w-4 h-4 text-slate-600" />
              </Button>
            </div>

            <Button
              variant="outline"
              className={`text-slate-600 border-slate-300 ${isTestPanelOpen ? 'bg-slate-100 border-slate-400' : ''}`}
              onClick={() => setIsTestPanelOpen(!isTestPanelOpen)}
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Test Bot
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Flow
            </Button>
          </div>
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          onNodesDelete={onNodesDelete}
          fitView
          deleteKeyCode="Delete"
          multiSelectionKeyCode="Shift"
          selectionOnDrag={true}
          className="bg-slate-50"
          defaultEdgeOptions={{
            type: 'custom',
            style: { stroke: '#94a3b8', strokeWidth: 2 },
            animated: true
          }}
        >
          <Background color="#cbd5e1" gap={16} size={1} />
          <Controls className="bg-white border border-border shadow-sm rounded-lg text-slate-600" />
          <MiniMap className="border border-border shadow-sm rounded-lg" zoomable pannable />
        </ReactFlow>

        <PropertiesPanel />
        <TestChatPanel isOpen={isTestPanelOpen} onClose={() => setIsTestPanelOpen(false)} />
      </div>
    </div>
  );
}

export default function BuilderPage() {
  return (
    <ReactFlowProvider>
      <FlowBuilder />
    </ReactFlowProvider>
  );
}
