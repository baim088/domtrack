import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email belum sesuai."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(80, "Nama lengkap maksimal 80 karakter."),
    email: z.string().trim().email("Format email belum sesuai."),
    password: z.string().min(8, "Kata sandi minimal 8 karakter."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi belum cocok.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Format email belum sesuai."),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Kata sandi baru minimal 8 karakter."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi belum cocok.",
    path: ["confirmPassword"],
  });
