// WhatsApp Flow Type Definitions

export type FieldType =
    | 'short_text'
    | 'long_text'
    | 'number'
    | 'email'
    | 'phone'
    | 'dropdown'
    | 'date';

export interface WhatsAppFlowField {
    id: string;
    type: FieldType;
    label: string;
    variable: string;
    required: boolean;
    placeholder?: string;
    options?: string[]; // For dropdown
    validation?: {
        min?: number;
        max?: number;
        pattern?: string;
    };
}

export interface WhatsAppFlowButton {
    label: string;
    action: 'next_screen' | 'submit';
}

export interface WhatsAppFlowScreen {
    id: string;
    title: string;
    description?: string;
    fields: WhatsAppFlowField[];
    button: WhatsAppFlowButton;
}

export interface WhatsAppFlow {
    id: string;
    name: string;
    description?: string;
    screens: WhatsAppFlowScreen[];
    createdAt?: string;
    updatedAt?: string;
}

export interface WhatsAppFlowExecution {
    flowId: string;
    currentScreenIndex: number;
    formData: Record<string, any>;
    isComplete: boolean;
}
