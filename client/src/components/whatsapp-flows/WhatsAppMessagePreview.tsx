import React from 'react';
import { ExternalLink } from 'lucide-react';

interface WhatsAppMessagePreviewProps {
    headerText?: string;
    bodyText: string;
    footerText?: string;
    buttonLabel: string;
    compact?: boolean;
}

export function WhatsAppMessagePreview({
    headerText,
    bodyText,
    footerText,
    buttonLabel,
    compact = false
}: WhatsAppMessagePreviewProps) {
    // Format WhatsApp markdown to HTML
    const formatText = (text: string) => {
        if (!text) return '';

        // Bold: *text* -> <strong>text</strong>
        let formatted = text.replace(/\*([^*]+)\*/g, '<strong>$1</strong>');

        // Italic: _text_ -> <em>text</em>
        formatted = formatted.replace(/_([^_]+)_/g, '<em>$1</em>');

        // Strikethrough: ~text~ -> <s>text</s>
        formatted = formatted.replace(/~([^~]+)~/g, '<s>$1</s>');

        return formatted;
    };

    if (compact) {
        return (
            <div className="bg-white rounded-lg border border-slate-200 p-2 text-xs">
                <div className="text-slate-600 line-clamp-2" dangerouslySetInnerHTML={{ __html: formatText(bodyText) }} />
                <div className="mt-1 text-blue-600 font-medium truncate">📱 {buttonLabel}</div>
            </div>
        );
    }

    return (
        <div className="bg-gradient-to-b from-slate-100 to-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="text-xs text-slate-500 mb-2 font-medium">Preview</div>

            {/* WhatsApp Message Bubble */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden max-w-sm">
                {/* Header */}
                {headerText && (
                    <div className="px-4 pt-3 pb-2 border-b border-slate-100">
                        <div className="text-sm font-semibold text-slate-800">{headerText}</div>
                    </div>
                )}

                {/* Body */}
                <div className="px-4 py-3">
                    <div
                        className="text-sm text-slate-700 whitespace-pre-wrap break-words"
                        dangerouslySetInnerHTML={{ __html: formatText(bodyText) }}
                    />
                </div>

                {/* Footer */}
                {footerText && (
                    <div className="px-4 pb-3">
                        <div className="text-xs text-slate-500">{footerText}</div>
                    </div>
                )}

                {/* Interactive Button */}
                <div className="px-4 pb-3">
                    <button className="w-full bg-white border-2 border-blue-500 text-blue-600 font-medium py-2.5 px-4 rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center gap-2 text-sm">
                        <ExternalLink className="w-4 h-4" />
                        {buttonLabel}
                    </button>
                </div>

                {/* WhatsApp timestamp */}
                <div className="px-4 pb-2 text-right">
                    <span className="text-[10px] text-slate-400">
                        {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
            </div>

            <div className="mt-2 text-xs text-slate-500 italic">
                This is a preview of the interactive message. The actual form will open when the button is clicked.
            </div>
        </div>
    );
}
