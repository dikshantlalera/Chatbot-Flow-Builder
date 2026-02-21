import React from "react";
import { Smartphone } from "lucide-react";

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

interface MobilePreviewProps {
    screen: Screen;
}

export function MobilePreview({ screen }: MobilePreviewProps) {
    const renderField = (field: Field) => {
        const baseInputClasses = "w-full px-4 py-3 border-2 border-transparent bg-[#f5f5f5] rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#25D366] focus:bg-white transition-all";

        switch (field.type) {
            case "short_text":
            case "email":
            case "phone":
                return (
                    <input
                        type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
                        placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                        className={baseInputClasses}
                        disabled
                    />
                );

            case "long_text":
                return (
                    <textarea
                        placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                        className={`${baseInputClasses} resize-none min-h-[100px]`}
                        rows={3}
                        disabled
                    />
                );

            case "number":
                return (
                    <input
                        type="number"
                        placeholder={field.placeholder || "0"}
                        className={baseInputClasses}
                        disabled
                    />
                );

            case "date":
                return (
                    <input
                        type="date"
                        className={baseInputClasses}
                        disabled
                    />
                );

            case "dropdown":
                return (
                    <select className={`${baseInputClasses} appearance-none bg-[#f5f5f5] cursor-pointer`} disabled>
                        <option>Select {field.label.toLowerCase()}</option>
                        {field.options?.map((option, idx) => (
                            <option key={idx} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                );

            default:
                return (
                    <input
                        type="text"
                        placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                        className={baseInputClasses}
                        disabled
                    />
                );
        }
    };

    return (
        <div className="w-[400px] bg-gradient-to-br from-slate-50 to-slate-100 border-l border-slate-200 flex flex-col items-center justify-center py-8 px-6 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 mb-6 text-slate-600">
                <Smartphone className="w-5 h-5" />
                <span className="text-sm font-semibold">Live Preview</span>
            </div>

            {/* Mobile Device Container */}
            <div className="w-[360px] h-[640px] bg-white rounded-[24px] shadow-2xl overflow-hidden flex flex-col">

                {/* Fixed Header */}
                <div className="bg-white border-b border-slate-200 px-6 py-4 flex-shrink-0">
                    <h1 className="text-xl font-bold text-slate-900">
                        {screen.title || "Untitled Screen"}
                    </h1>
                    {screen.description && (
                        <p className="text-sm text-slate-600 mt-1">
                            {screen.description}
                        </p>
                    )}
                </div>

                {/* Scrollable Form Body */}
                <div className="flex-1 overflow-y-auto px-6 py-6 bg-white">
                    {screen.fields.length === 0 ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center text-slate-400">
                                <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center">
                                    <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <p className="text-sm font-medium">No fields added</p>
                                <p className="text-xs mt-1">Add fields to see them here</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {screen.fields.map((field) => (
                                <div key={field.id} className="space-y-2">
                                    <label className="block text-sm font-semibold text-slate-700">
                                        {field.label}
                                        {field.required && (
                                            <span className="text-red-500 ml-1">*</span>
                                        )}
                                    </label>
                                    {renderField(field)}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Sticky Submit Button */}
                <div className="flex-shrink-0 px-6 py-4 bg-white border-t border-slate-100">
                    <button
                        className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white font-semibold py-3.5 rounded-xl transition-all shadow-sm active:scale-[0.98]"
                        disabled
                    >
                        {screen.button.label || "Submit"}
                    </button>
                </div>
            </div>

            {/* Footer Label */}
            <div className="mt-4 text-xs text-slate-500 text-center">
                Updates in real-time
            </div>
        </div>
    );
}