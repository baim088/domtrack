import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori belum diisi.")
    .max(60, "Nama kategori maksimal 60 karakter."),
  type: z.enum(["income", "expense"], {
    message: "Pilih jenis kategori (pemasukan atau pengeluaran).",
  }),
  icon: z.string().trim().min(1).default("tag"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Warna kategori belum sesuai.")
    .default("#F5A6A6"),
});

export type CategoryInput = z.infer<typeof categorySchema>;
