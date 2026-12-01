
import { z } from 'zod';

export const debtSchema = z.object({
  personName: z.string().trim().min(1).max(100),
  direction: z.enum(['receivable', 'payable']),
  originalAmountMinor: z.number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).default('')
});

export const paymentSchema = z.object({
  debtId: z.string().min(1),
  amountMinor: z.number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).default('')
});
