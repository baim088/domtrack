import { z } from "zod";

export const wishlistSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama barang atau kebutuhan belum diisi.")
    .max(120, "Nama maksimal 120 karakter."),
  estimated_price: z.coerce
    .number({ invalid_type_error: "Estimasi harga harus berupa angka." })
    .positive("Estimasi harga harus lebih dari Rp0."),
  priority: z.enum(["low", "medium", "high"]),
  product_url: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^https?:\/\/.+/i.test(v),
      "Tautan produk harus diawali http:// atau https://"
    ),
  target_date: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal target beli belum sesuai."),
  savings_goal_id: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || v === "none" || /^[0-9a-f-]{36}$/i.test(v),
      "Target tabungan belum sesuai."
    ),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});
