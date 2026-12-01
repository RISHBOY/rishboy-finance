
import { z } from 'zod';

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),

  amountMinor: z.number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER),

  description: z.string()
    .trim()
    .min(1)
    .max(120),

  categoryId: z.string().min(1).max(100),

  walletId: z.string().min(1).max(100),

  paymentMethod: z.enum([
    'cash',
    'bank',
    'card',
    'ewallet',
    'other'
  ]),

  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

  notes: z.string().max(1000).default('')
});

export const budgetSchema = z.object({
  name: z.string().trim().min(1).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  plannedMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
}).refine(
  data => data.startDate <= data.endDate,
  { message: 'End date must not be before start date' }
);
