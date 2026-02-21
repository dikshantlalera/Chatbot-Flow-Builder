import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type FlowInput, type FlowUpdateInput } from "@shared/routes";
import { Flow } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// GET /api/flows
export function useFlows() {
  return useQuery({
    queryKey: [api.flows.list.path],
    queryFn: async () => {
      const res = await fetch(api.flows.list.path);
      if (!res.ok) throw new Error("Failed to fetch flows");
      return api.flows.list.responses[200].parse(await res.json());
    },
  });
}

// GET /api/flows/:id
export function useFlow(id: string) {
  return useQuery({
    queryKey: [api.flows.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const url = buildUrl(api.flows.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch flow");
      return api.flows.get.responses[200].parse(await res.json());
    },
  });
}

// POST /api/flows
export function useCreateFlow() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: FlowInput) => {
      const res = await fetch(api.flows.create.path, {
        method: api.flows.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create flow");
      return api.flows.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.flows.list.path] });
      toast({ title: "Flow created", description: "Your new flow has been created." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create flow", variant: "destructive" });
    }
  });
}

// PUT /api/flows/:id
export function useUpdateFlow() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & FlowUpdateInput) => {
      const url = buildUrl(api.flows.update.path, { id });
      const res = await fetch(url, {
        method: api.flows.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update flow");
      return api.flows.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.flows.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.flows.get.path, data.id] });
      toast({ title: "Saved", description: "Flow saved successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save flow", variant: "destructive" });
    }
  });
}

// DELETE /api/flows/:id
export function useDeleteFlow() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const url = buildUrl(api.flows.delete.path, { id });
      const res = await fetch(url, { method: api.flows.delete.method });
      if (!res.ok) throw new Error("Failed to delete flow");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.flows.list.path] });
      toast({ title: "Deleted", description: "Flow has been deleted." });
    },
  });
}

// POST /api/ai/generate
export function useAIGenerate() {
  return useMutation({
    mutationFn: async (prompt: string) => {
      const res = await fetch(api.ai.generate.path, {
        method: api.ai.generate.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ message: "AI generation failed" }));
        throw new Error(errData.message || "AI generation failed");
      }
      return api.ai.generate.responses[200].parse(await res.json());
    },
  });
}
