import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(60, "Nama kategori maksimal 60 karakter."),
  type: z.enum(["income", "expense"], {
    message: "Pilih jenis kategori (pemasukan atau pengeluaran).",
  }),
  icon: z.string().trim().min(1).default("tag"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex 6 digit.")
    .default("#E5534B"),
});

export type CategoryInput = z.infer<typeof categorySchema>;
