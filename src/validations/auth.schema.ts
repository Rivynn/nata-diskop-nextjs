import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Email/Username/NIP wajib diisi'),
  password: z.string().min(6, { message: "Password minimal 6 karakter" }),
});
