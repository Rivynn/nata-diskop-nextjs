import { z} from "zod";


export const createParticipantSchema = z.object({
  fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
  email: z.string().trim().email('Format email tidak valid'),
  nik: z.string().trim().length(16, 'NIK harus 16 digit'),
  phone: z.string().trim().min(10, 'Nomor HP minimal 10 digit'),
  institution: z.string().trim().optional(),
  businessName: z.string().trim().optional(),
  businessField: z.string().trim().optional()
})
