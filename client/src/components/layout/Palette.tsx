import React, { useState } from 'react';
import {
  MessageSquare, HelpCircle, List, Wand2, Sparkles, Search, Bot,
  Settings, Bell, BellOff, Tag, Lightbulb, Users, UserPlus, MessageCircle,
  LayoutGrid, Clock, ArrowRightLeft, Webhook, FileSpreadsheet, Grid3X3, ShoppingCart, Brain, Zap
} from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAIGenerate } from '@/hooks/use-flows';
import { useToast } from "@/hooks/use-toast";
import useFlowStore from '@/components/flow/store';

export function Palette() {
  const [prompt, setPrompt] = useState("");
  const { mutate: generateAI, isPending } = useAIGenerate();
  const { toast } = useToast();
  const { addNode, nodes, edges, setNodes, setEdges } = useFlowStore();

  // Sub-menu state
  const [activeSubMenu, setActiveSubMenu] = useState<'main' | 'question'>('main');
  const [activeChannel, setActiveChannel] = useState<'whatsapp' | 'instagram' | 'messenger'>('whatsapp');

  const onDragStart = (event: React.DragEvent, nodeType: string, initialData?: any) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    if (initialData) {
      event.dataTransfer.setData('application/reactflow/data', JSON.stringify(initialData));
    }
    event.dataTransfer.effectAllowed = 'move';
  };

  // Helper to add node to center of screen (simplistic approximation or just add at random pos)
  // Since Palette doesn't know current view, we might just let users Drag for now, 
  // OR we can use a store action if we had "addNodeAtCenter". 
  // The user prompt says "On click -> places a ... NODE". 
  // For now, I'll support Dragging from the sub-menu items mainly, 
  // and Click could add it at a default position (e.g. {x: 100, y: 100} or offset from last node).
  const handleAddNode = (type: string, data?: any) => {
    addNode({
      id: crypto.randomUUID(),
      type,
      position: { x: 250, y: 100 + (nodes.length * 50) }, // Offset slightly
      data: { label: `${type} node`, ...data }
    });
    // Auto-close menu? User said "After node is placed... sub-menu auto-closes"
    setActiveSubMenu('main');
  };

  const DraggableItem = ({ type, icon: Icon, label, desc, color, onClick }: any) => {
    const colorClasses: any = {
      red: "bg-red-100 text-red-500 group-hover:bg-red-500",
      orange: "bg-orange-100 text-orange-500 group-hover:bg-orange-500",
      blue: "bg-blue-100 text-blue-500 group-hover:bg-blue-500",
      green: "bg-green-100 text-green-500 group-hover:bg-green-500",
      purple: "bg-purple-100 text-purple-500 group-hover:bg-purple-500",
      yellow: "bg-yellow-100 text-yellow-600 group-hover:bg-yellow-500",
      slate: "bg-slate-100 text-slate-500 group-hover:bg-slate-500",
      gray: "bg-gray-100 text-gray-500 group-hover:bg-gray-500",
    };

    return (
      <div
        className="bg-white p-3 rounded-lg border border-border shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing transition-all flex items-center gap-3 group"
        onDragStart={(event) => onDragStart(event, type)}
        draggable
        onClick={onClick}
      >
        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${colorClasses[color] || colorClasses.slate} group-hover:text-white`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <div className="text-sm font-medium text-slate-900">{label}</div>
          {desc && <div className="text-xs text-slate-500">{desc}</div>}
        </div>
      </div>
    );
  };

  const handleAIGenerate = () => {
    if (!prompt.trim()) return;
    generateAI(prompt, {
      onSuccess: (data) => {
        if (!data.nodes?.length) {
          toast({ title: "No flow generated", description: "Try a more specific prompt.", variant: "destructive" });
          return;
        }

        // Offset new nodes below any existing nodes to avoid overlap
        const yOffset = nodes.length > 0
          ? Math.max(...nodes.map((n) => n.position.y)) + 220
          : 0;

        const offsetNodes = data.nodes.map((n: any) => ({
          ...n,
          id: `ai_${Date.now()}_${n.id}`,
          position: { x: n.position?.x ?? 300, y: (n.position?.y ?? 0) + yOffset },
        }));

        // Remap edge source/target to use new offset IDs
        const idMap: Record<string, string> = {};
        data.nodes.forEach((n: any, i: number) => {
          idMap[n.id] = offsetNodes[i].id;
        });
        const offsetEdges = data.edges.map((e: any) => ({
          ...e,
          id: `ai_${Date.now()}_${e.id}`,
          source: idMap[e.source] ?? e.source,
          target: idMap[e.target] ?? e.target,
          type: 'custom',
          animated: true,
          style: { stroke: '#94a3b8', strokeWidth: 2 },
        }));

        setNodes([...nodes, ...offsetNodes]);
        setEdges([...edges, ...offsetEdges]);
        setPrompt("");
        toast({
          title: `✨ Flow generated!`,
          description: `${offsetNodes.length} nodes added to the canvas.`,
        });
      },
      onError: (err: any) => {
        toast({
          title: "Generation failed",
          description: err?.message || "Could not generate flow. Please try again.",
          variant: "destructive",
        });
      }
    });
  };


  // --- Sub-Menu Render ---
  if (activeSubMenu === 'question') {
    return (
      <div className="w-[280px] h-screen bg-slate-50 border-r border-border flex flex-col flex-shrink-0 animate-in slide-in-from-left duration-200">
        {/* Sub-Menu Header */}
        <div className="h-16 flex items-center px-4 border-b border-border bg-white gap-3">
          <Button variant="ghost" size="icon" onClick={() => setActiveSubMenu('main')}>
            <ArrowRightLeft className="w-4 h-4 rotate-180" /> {/* Back arrow */}
          </Button>
          <h2 className="font-semibold text-slate-900">Ask a question</h2>
        </div>

        {/* Channel Tabs */}
        <div className="flex border-b border-border bg-white">
          <button
            className={`flex-1 py-3 text-xs font-medium border-b-2 transition-colors ${activeChannel === 'whatsapp' ? 'border-green-500 text-green-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveChannel('whatsapp')}
          >
            WhatsApp
          </button>
          <button
            className={`flex-1 py-3 text-xs font-medium border-b-2 transition-colors ${activeChannel === 'instagram' ? 'border-purple-500 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveChannel('instagram')}
          >
            Instagram
          </button>
          <button
            className={`flex-1 py-3 text-xs font-medium border-b-2 transition-colors ${activeChannel === 'messenger' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveChannel('messenger')}
          >
            Messenger
          </button>
        </div>

        {/* Sub-Menu Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Question Card */}
          <div
            className="bg-white p-4 rounded-xl border border-orange-200 shadow-sm hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
            onClick={() => handleAddNode('question')}
            onDragStart={(e) => onDragStart(e, 'question')}
            draggable
          >
            <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500"></div>
            <div className="flex justify-between items-start mb-1">
              <span className="font-bold text-slate-800">Question</span>
              <HelpCircle className="w-5 h-5 text-orange-500" />
            </div>
            <p className="text-xs text-slate-500">Ask anything to the user</p>
          </div>

          {/* Buttons Card */}
          <div
            className="bg-white p-4 rounded-xl border border-orange-200 shadow-sm hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
            onClick={() => handleAddNode('buttons')}
            onDragStart={(e) => onDragStart(e, 'buttons')}
            draggable
          >
            <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500"></div>
            <div className="flex justify-between items-start mb-1">
              <span className="font-bold text-slate-800">Buttons</span>
              <div className="w-5 h-5 rounded-full border-2 border-orange-500 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
              </div>
            </div>
            <p className="text-xs text-slate-500">Choices based on buttons (Max 3)</p>
          </div>

          {/* List Card (WhatsApp Only) */}
          {activeChannel === 'whatsapp' && (
            <div
              className="bg-white p-4 rounded-xl border border-orange-200 shadow-sm hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
              onClick={() => handleAddNode('list')}
              onDragStart={(e) => onDragStart(e, 'list')}
              draggable
            >
              <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500"></div>
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-slate-800">List</span>
                <List className="w-5 h-5 text-orange-500" />
              </div>
              <p className="text-xs text-slate-500">Choices based on list (Max 10)</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- Main Palette Render ---
  return (
    <div className="w-[280px] h-screen bg-slate-50 border-r border-border flex flex-col flex-shrink-0">
      {/* Header */}
      <div className="h-16 flex items-center px-6 border-b border-border bg-white">
        <h2 className="font-semibold text-slate-900">Builder Palette</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">

        {/* Operations / AI */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            AI Assistant
          </div>
          <div className="bg-white p-3 rounded-xl border border-border shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-purple-600 font-medium text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Magic Builder</span>
            </div>
            <p className="text-xs text-slate-500">Describe what you want to build and let AI help you.</p>
            <div className="space-y-2">
              <Input
                placeholder="e.g. Pizza ordering flow..."
                className="h-8 text-xs"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <Button
                size="sm"
                className="w-full h-8 text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                onClick={handleAIGenerate}
                disabled={isPending}
              >
                {isPending ? <Wand2 className="w-3 h-3 mr-2 animate-spin" /> : <Wand2 className="w-3 h-3 mr-2" />}
                {isPending ? "Generating..." : "Generate Flow"}
              </Button>
            </div>
          </div>
        </div>

        {/* Draggable Nodes */}
        <div className="space-y-6">

          {/* Messages & Logic */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Messages & Logic</div>
            <div className="grid gap-3">
              <DraggableItem type="sendMessage" icon={MessageSquare} label="Send Message" desc="Text, Image, Video" color="red" />

              {/* "Ask Question" triggers sub-menu */}
              <DraggableItem
                type="question"
                icon={HelpCircle}
                label="Ask Question"
                desc="Capture user input"
                color="orange"
                onClick={() => setActiveSubMenu('question')} // Click opens sub-menu
              />

              <DraggableItem type="condition" icon={List} label="Condition" desc="Logic Gate" color="blue" />
            </div>
          </div>

          {/* Operations */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Operations</div>
            <div className="grid gap-3">
              <DraggableItem type="aiAssist" icon={Settings} label="AI Assist" color="gray" />
              <DraggableItem type="llm" icon={Brain} label="LLM Node" desc="AI with custom prompt" color="violet" />
              <DraggableItem type="subscribe" icon={Bell} label="Subscribe" color="yellow" />
              <DraggableItem type="unsubscribe" icon={BellOff} label="Unsubscribe" color="orange" />
              <DraggableItem type="updateAttribute" icon={Tag} label="Update Attribute" color="orange" />
              <DraggableItem type="setTags" icon={Lightbulb} label="Set Tags" color="yellow" />
              <DraggableItem type="assignTeam" icon={Users} label="Assign Team" color="blue" />
              <DraggableItem type="assignUser" icon={UserPlus} label="Assign User" color="green" />
              <DraggableItem type="triggerChatbot" icon={Bot} label="Trigger Flow" color="purple" />
              <DraggableItem type="updateChatStatus" icon={MessageCircle} label="Chat Status" color="red" />
              <DraggableItem type="template" icon={LayoutGrid} label="Template" color="purple" />
              <DraggableItem type="timeDelay" icon={Clock} label="Time Delay" color="slate" />
              <DraggableItem type="whatsappFlows" icon={ArrowRightLeft} label="WhatsApp Flow" color="green" />
            </div>
          </div>

          {/* Integrations */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Integrations</div>
            <div className="grid gap-3">
              <DraggableItem type="webhook" icon={Webhook} label="Webhook" color="yellow" />
              <DraggableItem type="googleSpreadsheet" icon={FileSpreadsheet} label="Google Sheet" color="green" />
              <DraggableItem type="triggerWhatsAppFlow" icon={LayoutGrid} label="WhatsApp Flow" desc="Launch form flow" color="purple" />
            </div>
          </div>

          {/* Catalog */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Catalog</div>
            <div className="grid gap-3">
              <DraggableItem type="sets" icon={Grid3X3} label="Sets" color="blue" />
              <DraggableItem type="product" icon={ShoppingCart} label="Product" color="purple" />
            </div>
          </div>

        </div>

        {/* Triggers (Visual only for now) */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Triggers
          </div>
          <div className="text-xs text-slate-400 italic">
            Flow starts automatically on new message
          </div>
          <div className="grid gap-3 pt-2">
            <DraggableItem type="keywordTrigger" icon={Zap} label="Keyword Trigger" desc="Starts on keyword match" color="green" />
          </div>
        </div>

      </div>
    </div>
  );
}
