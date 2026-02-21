import React from 'react';
import { cn } from '@/lib/utils';

export function formatWhatsAppMarkdown(text: string): string {
    if (!text) return '';
    // Bold: *text* -> <strong>text</strong>
    let formatted = text.replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
    // Italic: _text_ -> <em>text</em>
    formatted = formatted.replace(/_([^_]+)_/g, '<em>$1</em>');
    // Strikethrough: ~text~ -> <s>text</s>
    formatted = formatted.replace(/~([^~]+)~/g, '<s>$1</s>');
    return formatted;
}

interface FormattedTextProps {
    text: string;
    className?: string;
}

export function FormattedText({ text, className }: FormattedTextProps) {
    return (
        <div
            className={cn("whitespace-pre-wrap break-words", className)}
            dangerouslySetInnerHTML={{ __html: formatWhatsAppMarkdown(text) }}
        />
    );
}
