import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, ExternalLink, MessageSquare, Search, ChevronLeft } from "lucide-react";
import { useLocation, Link } from "wouter";
import { useFlows, useCreateFlow, useDeleteFlow } from "@/hooks/use-flows";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDistanceToNow } from "date-fns";

export default function FlowsPage() {
    const [, setLocation] = useLocation();
    const { data: flows, isLoading } = useFlows();
    const { mutate: createFlow, isPending: isCreating } = useCreateFlow();
    const { mutate: deleteFlow, isPending: isDeleting } = useDeleteFlow();

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newFlowName, setNewFlowName] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const handleCreate = () => {
        if (!newFlowName.trim()) return;

        createFlow(
            { name: newFlowName, nodes: [], edges: [] },
            {
                onSuccess: (newFlow) => {
                    setIsCreateOpen(false);
                    setNewFlowName("");
                    setLocation(`/app?flowId=${newFlow.id}`);
                }
            }
        );
    };

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); // Prevent card click
        if (confirm("Are you sure you want to delete this flow? This action cannot be undone.")) {
            deleteFlow(id);
        }
    };

    const filteredFlows = flows?.filter(flow =>
        flow.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen bg-slate-50">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-8 py-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-slate-500 hover:text-slate-900"
                            onClick={() => window.history.back()}
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Chatbot Flows</h1>
                            <p className="text-sm text-slate-500 mt-1">
                                Create and manage your automated chatbot conversation flows
                            </p>
                        </div>
                    </div>
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2">
                                <Plus className="w-4 h-4" />
                                New Flow
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Flow</DialogTitle>
                                <DialogDescription>
                                    Give your new chatbot flow a name to get started.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="name" className="text-right">
                                        Name
                                    </Label>
                                    <Input
                                        id="name"
                                        value={newFlowName}
                                        onChange={(e) => setNewFlowName(e.target.value)}
                                        className="col-span-3"
                                        placeholder="e.g., Customer Support Bot"
                                        autoFocus
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                                <Button onClick={handleCreate} disabled={!newFlowName.trim() || isCreating}>
                                    {isCreating ? "Creating..." : "Create Flow"}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Search and Filters */}
                <div className="flex items-center gap-4">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Search flows..."
                            className="pl-9 bg-slate-50 border-slate-200"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-8">
                {filteredFlows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                            <MessageSquare className="w-8 h-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">No flows found</h3>
                        <p className="text-sm text-slate-500 mb-6 max-w-md">
                            {searchQuery ? "No flows match your search." : "Get started by creating your first chatbot flow to automate conversations."}
                        </p>
                        {!searchQuery && (
                            <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
                                <Plus className="w-4 h-4" />
                                Create Your First Flow
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredFlows.map((flow) => (
                            <div
                                key={flow.id}
                                className="bg-white rounded-xl border border-slate-200 hover:border-primary/50 hover:shadow-md transition-all group cursor-pointer flex flex-col"
                                onClick={() => setLocation(`/app?flowId=${flow.id}`)}
                            >
                                <div className="p-6 flex-1">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                            <MessageSquare className="w-5 h-5" />
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 hover:text-red-600 hover:bg-red-50"
                                                onClick={(e) => handleDelete(e, flow.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <h3 className="font-semibold text-slate-900 text-lg mb-1 truncate" title={flow.name}>
                                        {flow.name}
                                    </h3>
                                    <p className="text-sm text-slate-500 line-clamp-2">
                                        {flow.nodes?.length || 0} nodes • {flow.edges?.length || 0} connections
                                    </p>
                                </div>

                                <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 rounded-b-xl flex items-center justify-between text-xs text-slate-500">
                                    <span>Updated {formatDistanceToNow(new Date(flow.updatedAt || flow.createdAt || new Date()), { addSuffix: true })}</span>
                                    <span className="font-medium text-primary flex items-center gap-1 group-hover:underline">
                                        Open Builder <ExternalLink className="w-3 h-3" />
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
