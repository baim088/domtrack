import { z } from "zod";

export const accountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama akun wajib diisi.")
    .max(80, "Nama akun maksimal 80 karakter."),
  type: z.enum(["cash", "bank", "e_wallet"], {
    message: "Pilih jenis akun yang valid.",
  }),
  initial_balance: z.coerce
    .number({ message: "Saldo awal harus berupa angka." })
    .min(-999999999999, "Nominal terlalu kecil.")
    .max(999999999999, "Nominal terlalu besar."),
  icon: z.string().trim().min(1).default("wallet"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex 6 digit.")
    .default("#3B82D6"),
});

export type AccountInput = z.infer<typeof accountSchema>;
