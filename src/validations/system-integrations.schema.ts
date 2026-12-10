
import { z } from 'zod'

export const systemIntegrationKeyEnum = z.enum([
  'WHATSAPP',
  'TELEGRAM',
  'DISCORD',
  'EMAIL',
  'BROWSER',
  'WEBHOOK'
])

export type SystemIntegrationKeyType = z.infer<
  typeof systemIntegrationKeyEnum
>

// ==============================
// EMAIL CONFIG
// ==============================

export const emailConfigSchema = z.object({
  fromName: z
    .string()
    .trim()
    .min(1, 'Nama pengirim wajib diisi.')
    .max(120),

  fromEmail: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine(
      val => !val || z.string().email().safeParse(val).success,
      {
        message: 'Format alamat email pengirim tidak valid.'
      }
    ),

  host: z
    .string()
    .trim()
    .min(3, 'SMTP Host wajib diisi.')
    .max(191),

  port: z.coerce
    .number()
    .int()
    .min(1, 'Port minimal 1.')
    .max(65535, 'Port maksimal 65535.'),

  encryption: z.enum(['NONE', 'TLS', 'SSL']),

  username: z
    .string()
    .trim()
    .min(1, 'Username SMTP wajib diisi.')
    .max(191),

  password: z
    .string()
    .min(1, 'Password SMTP wajib diisi.')
})

// ==============================
// TELEGRAM CONFIG
// ==============================

export const telegramConfigSchema = z.object({
  botToken: z
    .string()
    .trim()
    .min(10, 'Token bot wajib diisi (minimal 10 karakter).'),

  botUsername: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal('')),

  displayName: z
    .string()
    .trim()
    .min(1, 'Nama bot wajib diisi.')
    .max(150)
    .optional(),

  avatarUrl: z
    .string()
    .trim()
    .max(255)
    .optional()
    .or(z.literal('')),

  welcomeMessage: z
    .string()
    .trim()
    .max(2000)
    .optional(),

  linkedSuccessText: z
    .string()
    .trim()
    .max(2000)
    .optional(),

  disableNotification: z
    .boolean()
    .optional(),

  disableWebPreview: z
    .boolean()
    .optional()
})

// ==============================
// WHATSAPP CONFIG
// ==============================

export const whatsappConfigSchema = z.object({
  apiUrl: z
    .string()
    .trim()
    .url('URL API WhatsApp tidak valid.'),

  apiKey: z
    .string()
    .trim()
    .min(4, 'API Key WhatsApp wajib diisi.'),

  senderNumber: z
    .string()
    .trim()
    .min(8, 'Nomor pengirim wajib diisi.')
})

// ==============================
// DISCORD CONFIG
// ==============================

export const discordConfigSchema = z.object({
  webhookUrl: z
    .string()
    .trim()
    .regex(
      /^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/i,
      'Format URL Webhook Discord tidak valid.'
    ),

  username: z
    .string()
    .trim()
    .min(1, 'Nama bot Discord wajib diisi.')
    .max(100)
})

// ==============================
// BROWSER CONFIG
// ==============================

export const browserConfigSchema = z.object({
  appTitle: z
    .string()
    .trim()
    .min(1, 'Nama notifikasi wajib diisi.')
    .max(120),

  iconUrl: z
    .string()
    .trim()
    .max(255)
    .optional()
    .or(z.literal(''))
})

// ==============================
// WEBHOOK CONFIG
// ==============================

export const webhookConfigSchema = z.object({
  endpointUrl: z
    .string()
    .trim()
    .url('Endpoint URL Webhook tidak valid.'),

  secretToken: z
    .string()
    .trim()
    .min(6, 'Secret Token minimal 6 karakter.'),

  method: z.enum(['POST', 'PUT'])
})

// ==============================
// SAVE INTEGRATION
// ==============================

export const saveSystemIntegrationSchema = z.object({
  key: systemIntegrationKeyEnum,

  isEnabled: z
    .boolean()
    .default(true),

  confirmed: z
    .boolean()
    .refine(
      val => val === true,
      'Centang konfirmasi terlebih dahulu sebelum menyimpan perubahan.'
    ),

  config: z.record(
    z.string(),
    z.unknown()
  )
})

// ==============================
// TOGGLE INTEGRATION
// ==============================

export const toggleSystemIntegrationSchema = z.object({
  key: systemIntegrationKeyEnum,

  isEnabled: z.boolean(),

  confirmed: z
    .boolean()
    .refine(
      val => val === true,
      'Konfirmasi diperlukan untuk mengubah status layanan.'
    )
})

// ==============================
// TYPES
// ==============================

export type SaveSystemIntegrationInput = z.infer<
  typeof saveSystemIntegrationSchema
>

export type ToggleSystemIntegrationInput = z.infer<
  typeof toggleSystemIntegrationSchema
>
