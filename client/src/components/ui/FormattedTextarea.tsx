import React, { useRef, useEffect } from 'react';
import { Textarea } from './textarea';
import { cn } from '@/lib/utils';
import { Bold, Italic, Strikethrough } from 'lucide-react';

interface FormattedTextareaProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    minHeight?: string;
    id?: string;
    disabled?: boolean;
}

export function FormattedTextarea({
    value,
    onChange,
    placeholder,
    className,
    minHeight = "min-h-[100px]",
    id,
    disabled
}: FormattedTextareaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleFormat = (tag: string) => {
        const textarea = textareaRef.current;
        if (!textarea || disabled) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentText = value || '';
        const selectedText = currentText.substring(start, end);

        let newText = '';
        let newCursorPos = 0;

        if (selectedText) {
            // Wrap selected text
            newText = currentText.substring(0, start) +
                tag + selectedText + tag +
                currentText.substring(end);
            newCursorPos = end + (tag.length * 2); // Move to end of wrapped text
        } else {
            // Insert tag at cursor
            newText = currentText.substring(0, start) +
                tag + tag +
                currentText.substring(end);
            newCursorPos = start + tag.length; // Move to middle of tags
        }

        onChange(newText);

        // Restore focus and cursor
        setTimeout(() => {
            textarea.focus();
            if (selectedText) {
                // Select the wrapped text (excluding tags)
                textarea.setSelectionRange(start + tag.length, end + tag.length);
            } else {
                // Place cursor between tags
                textarea.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (disabled) return;

        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'b':
                    e.preventDefault();
                    handleFormat('*');
                    break;
                case 'i':
                    e.preventDefault();
                    handleFormat('_');
                    break;
                case 's':
                    e.preventDefault();
                    handleFormat('~');
                    break;
            }
        }
    };

    return (
        <div className="space-y-1.5 group">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 opacity-100 transition-opacity">
                    <button
                        type="button"
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900 transition-colors"
                        title="Bold (Ctrl+B)"
                        onClick={() => handleFormat('*')}
                        disabled={disabled}
                    >
                        <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900 transition-colors"
                        title="Italic (Ctrl+I)"
                        onClick={() => handleFormat('_')}
                        disabled={disabled}
                    >
                        <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900 transition-colors"
                        title="Strikethrough (Ctrl+S)"
                        onClick={() => handleFormat('~')}
                        disabled={disabled}
                    >
                        <Strikethrough className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>
            <Textarea
                id={id}
                ref={textareaRef}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                className={cn(`${minHeight} font-mono text-sm bg-white border-slate-200 focus:border-green-500`, className)}
                disabled={disabled}
            />
        </div>
    );
}
