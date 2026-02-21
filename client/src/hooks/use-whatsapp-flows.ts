import { useQuery } from '@tanstack/react-query';

export interface WhatsAppFlow {
    id: string;
    name: string;
    description?: string;
    screens: any[];
    createdAt: string;
    updatedAt: string;
}

export function useWhatsAppFlows() {
    return useQuery<WhatsAppFlow[]>({
        queryKey: ['whatsapp-flows'],
        queryFn: async () => {
            const res = await fetch('/api/whatsapp-flows');
            if (!res.ok) {
                throw new Error('Failed to fetch WhatsApp Flows');
            }
            return res.json();
        },
        staleTime: 30000, // 30 seconds
    });
}
