import { z } from 'zod'

const avatarSchema = z
  .string()
  .trim()
  .refine(
    val =>
      !val ||
      val.startsWith('/') ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
    { message: 'Format foto profil tidak valid.' }
  )
  .optional()
  .nullable()

const nipSchema = z
  .string()
  .trim()
  .max(50, 'NIP maksimal 50 karakter.')
  .refine(
    val => !val || /^[0-9\s-]+$/.test(val),
    { message: 'Format NIP tidak valid.' }
  )
  .optional()
  .nullable()

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(150),
  email: z.string().trim().email('Format email tidak valid.').max(191),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^8\d{9,11}$/, 'Nomor HP harus diawali 8 dan terdiri dari 10–12 digit.'),
  nip: nipSchema,
  birthPlace: z.string().trim().min(2, 'Tempat lahir wajib diisi.').max(120),
  birthDate: z
    .union([z.string(), z.date()])
    .nullable()
    .refine(val => {
      if (!val) return false
      const d = val instanceof Date ? val : new Date(val)

      return !Number.isNaN(d.getTime())
    }, 'Tanggal lahir wajib diisi.'),
  gender: z.enum(['male', 'female']),

  provinceCode: z.string().trim().min(1, 'Provinsi wajib dipilih.').max(20),
  provinceName: z.string().trim().max(120).optional().nullable(),
  regencyCode: z.string().trim().min(1, 'Kabupaten / Kota wajib dipilih.').max(20),
  regencyName: z.string().trim().max(120).optional().nullable(),
  districtCode: z.string().trim().min(1, 'Kecamatan wajib dipilih.').max(20),
  districtName: z.string().trim().max(120).optional().nullable(),
  villageCode: z.string().trim().min(1, 'Kelurahan / Desa wajib dipilih.').max(20),
  villageName: z.string().trim().max(120).optional().nullable(),

  address: z.string().trim().min(10, 'Alamat lengkap terlalu singkat.'),
  postalCode: z.string().trim().regex(/^\d{5}$/, 'Kode pos harus terdiri dari 5 digit.'),

  education: z.string().trim().max(100).optional().nullable(),
  institution: z.string().trim().max(150).optional().nullable(),
  graduationYear: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(val => {
      if (!val) return true
      const year = Number(val)
      const maxYear = new Date().getFullYear() + 10

      return /^\d{4}$/.test(val) && year >= 1950 && year <= maxYear
    }, 'Masukkan tahun lulus yang valid.'),

  avatar: avatarSchema
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
