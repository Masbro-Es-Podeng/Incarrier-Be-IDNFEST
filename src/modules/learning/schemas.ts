import { z } from "zod";

const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/, "Idempotency key hanya boleh berisi huruf, angka, '.', '_', ':' atau '-'.");

export const startRunBodySchema = z.object({}).strict();

export const submitActivityBodySchema = z
  .object({
    response: z.record(z.unknown()),
    idempotency_key: idempotencyKeySchema.optional()
  })
  .strict();

export type SubmitActivityBody = z.infer<typeof submitActivityBodySchema>;
