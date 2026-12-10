import { z } from 'zod'

export const botProviderSchema = z.enum(['telegram', 'whatsapp', 'discord'])
export const pairingProviderSchema = z.enum(['telegram', 'whatsapp'])
export const channelIdSchema = z.enum(['gmail', 'browser'])

export const discordWebhookSchema = z
  .string()
  .trim()
  .min(1, 'Webhook URL Discord wajib diisi.')
  .max(500, 'Webhook URL Discord terlalu panjang.')
  .refine(
    val => /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/i.test(val),
    'Format URL Webhook Discord tidak valid.'
  )

export const createBotPairingSchema = z.object({
  provider: pairingProviderSchema,
  pairingCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^DSKP-[A-Z0-9]{6}$/, 'Format kode pairing harus DSKP-XXXXXX (6 karakter huruf/angka).')
})

export const patchIntegrationSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('bot'),
    id: botProviderSchema,
    action: z.enum(['connect', 'disconnect', 'toggle']),
    webhookUrl: z.string().trim().max(500).optional(),
    enabled: z.boolean().optional()
  }),
  z.object({
    type: z.literal('channel'),
    id: channelIdSchema,
    enabled: z.boolean()
  })
])

export const connectGoogleSchema = z
  .object({
    expectedEmail: z.string().trim().email('Format email tidak valid.').optional(),
    googleId: z.string().trim().min(1).max(191).optional()
  })
  .optional()

export type CreateBotPairingInput = z.infer<typeof createBotPairingSchema>
export type PatchIntegrationInput = z.infer<typeof patchIntegrationSchema>
export type ConnectGoogleInput = z.infer<typeof connectGoogleSchema>
