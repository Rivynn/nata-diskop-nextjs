import { z } from 'zod'

export const createSignatureSchema = z.object({
  image: z
    .string()
    .trim()
    .min(20, 'Gambar tanda tangan tidak valid.')
    .refine(
      val =>
        val.startsWith('data:image/png;base64,') ||
        val.startsWith('/uploads/signatures/') ||
        /^https?:\/\//i.test(val),
      'Format gambar tanda tangan harus PNG.'
    ),
  penSize: z.coerce.number().int().min(1).max(16).default(3)
})

export type CreateSignatureInput = z.infer<typeof createSignatureSchema>
