import { create } from 'zustand';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
} from 'reactflow';
import { temporal } from 'zundo';
import { v4 as uuidv4 } from 'uuid';

export type FlowState = {
  nodes: Node[];
  edges: Edge[];
  selectedNode: Node | null;
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  addNode: (node: Node) => void;
  updateNodeData: (id: string, data: any) => void;
  setSelectedNode: (node: Node | null) => void;
  deleteNode: (id: string) => void;
  deleteEdge: (id: string) => void;
  disconnectNode: (id: string) => void;
  duplicateNode: (id: string) => void;
};

const useFlowStore = create<FlowState>()(
  temporal(
    (set, get) => ({
      nodes: [],
      edges: [],
      selectedNode: null,

      onNodesChange: (changes: NodeChange[]) => {
        set({
          nodes: applyNodeChanges(changes, get().nodes),
        });
      },

      onEdgesChange: (changes: EdgeChange[]) => {
        set({
          edges: applyEdgeChanges(changes, get().edges),
        });
      },

      onConnect: (connection: Connection) => {
        set({
          edges: addEdge(connection, get().edges),
        });
      },

      setNodes: (nodes: Node[]) => {
        set({ nodes });
      },

      setEdges: (edges: Edge[]) => {
        set({ edges });
      },

      addNode: (node: Node) => {
        set({
          nodes: [...get().nodes, node],
        });
      },

      updateNodeData: (id: string, data: any) => {
        set({
          nodes: get().nodes.map((node) => {
            if (node.id === id) {
              return { ...node, data: { ...node.data, ...data } };
            }
            return node;
          }),
          selectedNode: get().selectedNode?.id === id
            ? { ...get().selectedNode!, data: { ...get().selectedNode!.data, ...data } }
            : get().selectedNode
        });
      },

      setSelectedNode: (node: Node | null) => {
        set({ selectedNode: node });
      },

      deleteNode: (id: string) => {
        set((state) => ({
          nodes: state.nodes.filter((n) => n.id !== id),
          edges: state.edges.filter((e) => e.source !== id && e.target !== id),
          selectedNode: state.selectedNode?.id === id ? null : state.selectedNode
        }));
      },

      deleteEdge: (id: string) => {
        set((state) => ({
          edges: state.edges.filter((e) => e.id !== id),
        }));
      },

      disconnectNode: (id: string) => {
        set((state) => ({
          edges: state.edges.filter((e) => e.source !== id && e.target !== id),
        }));
      },

      duplicateNode: (id: string) => {
        const state = get();
        const nodeToDuplicate = state.nodes.find((n) => n.id === id);
        if (nodeToDuplicate) {
          const newNode = {
            ...nodeToDuplicate,
            id: uuidv4(),
            position: {
              x: nodeToDuplicate.position.x + 50,
              y: nodeToDuplicate.position.y + 50,
            },
            data: { ...nodeToDuplicate.data, label: `${nodeToDuplicate.data.label} (Copy)` },
            selected: false,
          };
          set({ nodes: [...state.nodes, newNode] });
        }
      },
    }),
    {
      limit: 100, // Undo history limit
      // exclude: (state) => !!state.selectedNode, 
    }
  )
);

export default useFlowStore;
