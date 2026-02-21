import { z } from 'zod';
import { insertFlowSchema, flows } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  flows: {
    list: {
      method: 'GET' as const,
      path: '/api/flows' as const,
      responses: {
        200: z.array(z.custom<typeof flows.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/flows/:id' as const,
      responses: {
        200: z.custom<typeof flows.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/flows' as const,
      input: insertFlowSchema,
      responses: {
        201: z.custom<typeof flows.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/flows/:id' as const,
      input: insertFlowSchema.partial(),
      responses: {
        200: z.custom<typeof flows.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/flows/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  ai: {
    generate: {
      method: 'POST' as const,
      path: '/api/ai/generate' as const,
      input: z.object({
        prompt: z.string(),
      }),
      responses: {
        200: z.object({
          nodes: z.array(z.any()),
          edges: z.array(z.any()),
        }),
        500: errorSchemas.internal,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type FlowInput = z.infer<typeof api.flows.create.input>;
export type FlowResponse = z.infer<typeof api.flows.create.responses[201]>;
export type FlowUpdateInput = z.infer<typeof api.flows.update.input>;
export type FlowsListResponse = z.infer<typeof api.flows.list.responses[200]>;
