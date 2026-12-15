import { z } from 'zod';

export const athleteDevelopmentSchemas = {
  progress: z.object({
    metricName: z.string().trim().min(1).max(80),
    metricValue: z.number().finite(),
    unit: z.string().max(24).default(''),
    recordedOn: z.string().date().optional(),
    note: z.string().max(500).optional(),
  }),
  injury: z.object({
    bodyArea: z.string().trim().min(1).max(80),
    occurredOn: z.string().date().optional(),
    severity: z.enum(['mild', 'moderate', 'serious']),
    details: z.string().max(2000).optional(),
  }),
  resource: z.object({
    title: z.string().trim().min(1).max(120),
    url: z.string().url().max(2000),
    resourceType: z.enum(['stats', 'video', 'article', 'other']).default('stats'),
  }),
};
