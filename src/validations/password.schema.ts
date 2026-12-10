import { z } from 'zod'

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi.'),
    newPassword: z
      .string()
      .min(8, 'Kata sandi baru minimal 8 karakter.')
      .max(128, 'Kata sandi baru maksimal 128 karakter.')
      .refine(val => /[a-z]/.test(val) && /[A-Z]/.test(val), {
        message: 'Kata sandi baru harus mengandung huruf besar dan huruf kecil.'
      })
      .refine(val => /[\d\W_]/.test(val), {
        message: 'Kata sandi baru harus mengandung angka atau karakter khusus.'
      }),
    confirmPassword: z.string().min(1, 'Konfirmasi kata sandi baru wajib diisi.')
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak cocok dengan kata sandi baru.'
  })
  .refine(data => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Kata sandi baru harus berbeda dari kata sandi saat ini.'
  })

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
