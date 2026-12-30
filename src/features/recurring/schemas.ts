import { z } from "zod";

export const recurringSchema = z
  .object({
    type: z.enum(["income", "expense"]),
    title: z
      .string()
      .trim()
      .min(1, "Judul transaksi rutin belum diisi.")
      .max(120, "Judul maksimal 120 karakter."),
    amount: z.coerce
      .number({ invalid_type_error: "Nominal harus berupa angka." })
      .positive("Nominal harus lebih dari Rp0."),
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    account_id: z.string().uuid("Pilih dompet yang sesuai."),
    category_id: z.string().uuid("Pilih kategori yang sesuai."),
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mulai belum dipilih."),
    end_date: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal berakhir belum sesuai."),
    note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
  })
  .refine((data) => !data.end_date || data.end_date >= data.start_date, {
    message: "Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.",
    path: ["end_date"],
  });

export type RecurringInput = z.infer<typeof recurringSchema>;
