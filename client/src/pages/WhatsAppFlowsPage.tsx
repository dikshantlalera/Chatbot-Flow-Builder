import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Eye, ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";

interface WhatsAppFlow {
    id: string;
    name: string;
    description?: string;
    screens: any[];
    createdAt: string;
    updatedAt: string;
}

export function WhatsAppFlowsPage() {
    const [, setLocation] = useLocation();
    const [flows, setFlows] = useState<WhatsAppFlow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchFlows();
    }, []);

    const fetchFlows = async () => {
        try {
            const res = await fetch("/api/whatsapp-flows");
            const data = await res.json();
            setFlows(data);
        } catch (error) {
            console.error("Failed to fetch WhatsApp flows:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this flow?")) return;

        try {
            await fetch(`/api/whatsapp-flows/${id}`, { method: "DELETE" });
            setFlows(flows.filter(f => f.id !== id));
        } catch (error) {
            console.error("Failed to delete flow:", error);
            alert("Failed to delete flow");
        }
    };

    const handleCreateNew = async () => {
        try {
            const res = await fetch("/api/whatsapp-flows", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: "Untitled Flow",
                    description: "",
                    screens: []
                })
            });
            const newFlow = await res.json();
            setLocation(`/whatsapp-flows/${newFlow.id}`);
        } catch (error) {
            console.error("Failed to create flow:", error);
            alert("Failed to create flow");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-slate-500">Loading...</div>
            </div>
        );
    }

    return (
        <div className="h-screen flex flex-col bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-8 py-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => window.history.back()}
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">WhatsApp Flows</h1>
                            <p className="text-sm text-slate-500 mt-1">
                                Create structured form-based flows for WhatsApp
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleCreateNew}
                        className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
                    >
                        <Plus className="w-5 h-5" />
                        Create Flow
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-8">
                {flows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                            <Plus className="w-8 h-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">No flows yet</h3>
                        <p className="text-sm text-slate-500 mb-6 max-w-md">
                            Create your first WhatsApp Flow to collect structured data from users through form-based screens.
                        </p>
                        <button
                            onClick={handleCreateNew}
                            className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-lg hover:bg-primary/90 transition-colors font-medium"
                        >
                            <Plus className="w-5 h-5" />
                            Create Your First Flow
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {flows.map((flow) => (
                            <div
                                key={flow.id}
                                className="bg-white rounded-lg border border-slate-200 hover:border-primary/50 transition-all hover:shadow-md group"
                            >
                                <div className="p-6">
                                    <div className="flex items-start justify-between mb-3">
                                        <h3 className="font-semibold text-slate-900 text-lg truncate flex-1">
                                            {flow.name}
                                        </h3>
                                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => setLocation(`/whatsapp-flows/${flow.id}`)}
                                                className="p-1.5 hover:bg-slate-100 rounded text-slate-600 hover:text-primary transition-colors"
                                                title="Edit"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(flow.id)}
                                                className="p-1.5 hover:bg-red-50 rounded text-slate-600 hover:text-red-600 transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {flow.description && (
                                        <p className="text-sm text-slate-500 mb-4 line-clamp-2">
                                            {flow.description}
                                        </p>
                                    )}

                                    <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-100">
                                        <span>{flow.screens.length} screen{flow.screens.length !== 1 ? 's' : ''}</span>
                                        <span>{new Date(flow.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                <div className="border-t border-slate-100 px-6 py-3 bg-slate-50 rounded-b-lg">
                                    <button
                                        onClick={() => setLocation(`/whatsapp-flows/${flow.id}`)}
                                        className="text-sm text-primary hover:text-primary/80 font-medium transition-colors"
                                    >
                                        Edit Flow →
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
