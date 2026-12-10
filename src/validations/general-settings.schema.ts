import { z } from 'zod'

export const saveGeneralSettingsSchema = z.object({
  applicationName: z
    .string()
    .trim()
    .min(1, 'Nama aplikasi wajib diisi.')
    .max(120, 'Nama aplikasi maksimal 120 karakter.'),
  institutionName: z
    .string()
    .trim()
    .min(1, 'Nama instansi wajib diisi.')
    .max(191, 'Nama instansi maksimal 191 karakter.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email resmi wajib diisi.')
    .email('Format email tidak valid.')
    .max(191),
  phoneNumber: z
    .string()
    .trim()
    .min(1, 'Nomor telepon wajib diisi.')
    .max(50, 'Nomor telepon maksimal 50 karakter.'),
  address: z
    .string()
    .trim()
    .min(1, 'Alamat wajib diisi.')
    .max(1000, 'Alamat maksimal 1000 karakter.'),
  description: z
    .string()
    .trim()
    .min(1, 'Deskripsi wajib diisi.')
    .max(500, 'Deskripsi maksimal 500 karakter.'),
  logoUrl: z
    .string()
    .trim()
    .max(255)
    .optional()
    .nullable()
})

export type SaveGeneralSettingsInput = z.infer<typeof saveGeneralSettingsSchema>
