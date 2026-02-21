import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Plus, Save, Eye, Trash2, GripVertical } from "lucide-react";
import { Sidebar } from "../layout/Sidebar";
import { MobilePreview } from "./MobilePreview";

interface Field {
    id: string;
    type: string;
    label: string;
    variable: string;
    required: boolean;
    placeholder?: string;
    options?: string[];
}

interface Screen {
    id: string;
    title: string;
    description?: string;
    fields: Field[];
    button: {
        label: string;
        action: string;
    };
}

interface Flow {
    id: string;
    name: string;
    description?: string;
    screens: Screen[];
}

const FIELD_TYPES = [
    { value: "short_text", label: "Short Text" },
    { value: "long_text", label: "Long Text" },
    { value: "number", label: "Number" },
    { value: "email", label: "Email" },
    { value: "phone", label: "Phone" },
    { value: "dropdown", label: "Dropdown" },
    { value: "date", label: "Date" },
];

export function WhatsAppFlowBuilder() {
    const [, params] = useRoute("/whatsapp-flows/:id");
    const [, setLocation] = useLocation();
    const [flow, setFlow] = useState<Flow | null>(null);
    const [selectedScreenIndex, setSelectedScreenIndex] = useState(0);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (params?.id) {
            fetchFlow(params.id);
        }
    }, [params?.id]);

    const fetchFlow = async (id: string) => {
        try {
            const res = await fetch(`/api/whatsapp-flows/${id}`);
            const data = await res.json();

            // Ensure flow has at least one screen
            if (!data.screens || data.screens.length === 0) {
                data.screens = [{
                    id: `screen_${Date.now()}`,
                    title: "New Screen",
                    fields: [],
                    button: {
                        label: "Submit",
                        action: "submit"
                    }
                }];
            }

            setFlow(data);
        } catch (error) {
            console.error("Failed to fetch flow:", error);
        }
    };

    const saveFlow = async () => {
        if (!flow) return;

        setSaving(true);
        try {
            const response = await fetch(`/api/whatsapp-flows/${flow.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: flow.name,
                    description: flow.description,
                    screens: flow.screens
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
                throw new Error(errorData.message || `Server error: ${response.status}`);
            }

            const savedFlow = await response.json();
            setFlow(savedFlow);

            // Success feedback
            alert("Flow saved successfully!");
        } catch (error) {
            console.error("Failed to save flow:", error);
            alert(`Failed to save flow: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setSaving(false);
        }
    };

    const addScreen = () => {
        if (!flow) return;

        const newScreen: Screen = {
            id: `screen_${Date.now()}`,
            title: "New Screen",
            fields: [],
            button: {
                label: "Continue",
                action: "next_screen"
            }
        };

        setFlow({
            ...flow,
            screens: [...flow.screens, newScreen]
        });
        setSelectedScreenIndex(flow.screens.length);
    };

    const deleteScreen = (index: number) => {
        if (!flow || flow.screens.length <= 1) {
            alert("You must have at least one screen");
            return;
        }

        const newScreens = flow.screens.filter((_, i) => i !== index);
        setFlow({ ...flow, screens: newScreens });
        setSelectedScreenIndex(Math.max(0, index - 1));
    };

    const updateScreen = (index: number, updates: Partial<Screen>) => {
        if (!flow) return;

        const newScreens = [...flow.screens];
        newScreens[index] = { ...newScreens[index], ...updates };
        setFlow({ ...flow, screens: newScreens });
    };

    const addField = () => {
        if (!flow) return;

        const screen = flow.screens[selectedScreenIndex];
        const newField: Field = {
            id: `field_${Date.now()}`,
            type: "short_text",
            label: "New Field",
            variable: "new_field",
            required: false,
            placeholder: ""
        };

        updateScreen(selectedScreenIndex, {
            fields: [...screen.fields, newField]
        });
    };

    const updateField = (fieldIndex: number, updates: Partial<Field>) => {
        if (!flow) return;

        const screen = flow.screens[selectedScreenIndex];
        const newFields = [...screen.fields];
        newFields[fieldIndex] = { ...newFields[fieldIndex], ...updates };

        // Auto-generate variable name from label
        if (updates.label) {
            const varName = updates.label
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '');
            newFields[fieldIndex].variable = varName;
        }

        updateScreen(selectedScreenIndex, { fields: newFields });
    };

    const deleteField = (fieldIndex: number) => {
        if (!flow) return;

        const screen = flow.screens[selectedScreenIndex];
        const newFields = screen.fields.filter((_, i) => i !== fieldIndex);
        updateScreen(selectedScreenIndex, { fields: newFields });
    };

    if (!flow) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-slate-500">Loading...</div>
            </div>
        );
    }

    if (!flow.screens || flow.screens.length === 0) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-slate-500">Error: No screens found</div>
            </div>
        );
    }

    const currentScreen = flow.screens[selectedScreenIndex];

    return (
        <div className="flex h-screen bg-slate-50">
            <Sidebar />

            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="bg-white border-b border-slate-200 px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setLocation("/whatsapp-flows")}
                                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div>
                                <input
                                    type="text"
                                    value={flow.name}
                                    onChange={(e) => setFlow({ ...flow, name: e.target.value })}
                                    className="text-xl font-bold text-slate-900 bg-transparent border-none focus:outline-none focus:ring-0 p-0"
                                />
                                <input
                                    type="text"
                                    value={flow.description || ""}
                                    onChange={(e) => setFlow({ ...flow, description: e.target.value })}
                                    placeholder="Add description..."
                                    className="text-sm text-slate-500 bg-transparent border-none focus:outline-none focus:ring-0 p-0 mt-1 block w-full"
                                />
                            </div>
                        </div>
                        <button
                            onClick={saveFlow}
                            disabled={saving}
                            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                            <Save className="w-4 h-4" />
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Screens List */}
                    <div className="w-64 bg-white border-r border-slate-200 overflow-y-auto">
                        <div className="p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-slate-900">Screens</h3>
                                <button
                                    onClick={addScreen}
                                    className="p-1.5 hover:bg-slate-100 rounded text-primary transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="space-y-2">
                                {flow.screens.map((screen, index) => (
                                    <div
                                        key={screen.id}
                                        onClick={() => setSelectedScreenIndex(index)}
                                        className={`p-3 rounded-lg cursor-pointer transition-colors ${index === selectedScreenIndex
                                            ? "bg-primary/10 border border-primary"
                                            : "bg-slate-50 border border-transparent hover:border-slate-300"
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-sm text-slate-900 truncate">
                                                    {screen.title}
                                                </div>
                                                <div className="text-xs text-slate-500 mt-1">
                                                    {screen.fields.length} field{screen.fields.length !== 1 ? 's' : ''}
                                                </div>
                                            </div>
                                            {flow.screens.length > 1 && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteScreen(index);
                                                    }}
                                                    className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Screen Editor */}
                    <div className="flex-1 overflow-y-auto p-8">
                        <div className="max-w-3xl mx-auto">
                            <div className="bg-white rounded-lg border border-slate-200 p-6 mb-6">
                                <h3 className="font-semibold text-slate-900 mb-4">Screen Settings</h3>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Screen Title
                                        </label>
                                        <input
                                            type="text"
                                            value={currentScreen.title}
                                            onChange={(e) => updateScreen(selectedScreenIndex, { title: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Description (Optional)
                                        </label>
                                        <textarea
                                            value={currentScreen.description || ""}
                                            onChange={(e) => updateScreen(selectedScreenIndex, { description: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                            rows={2}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Fields */}
                            <div className="bg-white rounded-lg border border-slate-200 p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-semibold text-slate-900">Form Fields</h3>
                                    <button
                                        onClick={addField}
                                        className="flex items-center gap-2 text-sm bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-colors"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Add Field
                                    </button>
                                </div>

                                {currentScreen.fields.length === 0 ? (
                                    <div className="text-center py-12 text-slate-500">
                                        <p className="mb-4">No fields yet</p>
                                        <button
                                            onClick={addField}
                                            className="text-primary hover:text-primary/80 font-medium"
                                        >
                                            Add your first field
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {currentScreen.fields.map((field, fieldIndex) => (
                                            <div
                                                key={field.id}
                                                className="p-4 border border-slate-200 rounded-lg hover:border-primary/50 transition-colors"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <GripVertical className="w-5 h-5 text-slate-400 mt-2 flex-shrink-0" />

                                                    <div className="flex-1 space-y-3">
                                                        <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                                                    Field Label
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={field.label}
                                                                    onChange={(e) => updateField(fieldIndex, { label: e.target.value })}
                                                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                                />
                                                            </div>

                                                            <div>
                                                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                                                    Field Type
                                                                </label>
                                                                <select
                                                                    value={field.type}
                                                                    onChange={(e) => updateField(fieldIndex, { type: e.target.value })}
                                                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                                >
                                                                    {FIELD_TYPES.map(type => (
                                                                        <option key={type.value} value={type.value}>
                                                                            {type.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                                Variable Name (auto-generated)
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={field.variable}
                                                                readOnly
                                                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-600 font-mono"
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-4">
                                                            <label className="flex items-center gap-2 text-sm text-slate-700">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={field.required}
                                                                    onChange={(e) => updateField(fieldIndex, { required: e.target.checked })}
                                                                    className="rounded border-slate-300 text-primary focus:ring-primary"
                                                                />
                                                                Required
                                                            </label>
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => deleteField(fieldIndex)}
                                                        className="p-2 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors flex-shrink-0"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Button Settings */}
                            <div className="bg-white rounded-lg border border-slate-200 p-6 mt-6">
                                <h3 className="font-semibold text-slate-900 mb-4">Submit Button</h3>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Button Label
                                        </label>
                                        <input
                                            type="text"
                                            value={currentScreen.button.label}
                                            onChange={(e) => updateScreen(selectedScreenIndex, {
                                                button: { ...currentScreen.button, label: e.target.value }
                                            })}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-2">
                                            Action
                                        </label>
                                        <select
                                            value={currentScreen.button.action}
                                            onChange={(e) => updateScreen(selectedScreenIndex, {
                                                button: { ...currentScreen.button, action: e.target.value }
                                            })}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                                        >
                                            <option value="next_screen">Next Screen</option>
                                            <option value="submit">Submit Form</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Mobile Preview Panel */}
                    <MobilePreview screen={currentScreen} />
                </div>
            </div>
        </div>
    );
}
