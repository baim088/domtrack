import { z } from "zod";

export const debtSchema = z.object({
  type: z.enum(["debt", "receivable"]),
  person_name: z
    .string()
    .trim()
    .min(1, "Nama pihak terkait belum diisi.")
    .max(100, "Nama pihak maksimal 100 karakter."),
  title: z
    .string()
    .trim()
    .min(1, "Keterangan belum diisi.")
    .max(120, "Keterangan maksimal 120 karakter."),
  total_amount: z.coerce
    .number({ invalid_type_error: "Nominal harus berupa angka." })
    .positive("Nominal harus lebih dari Rp0."),
  transaction_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal transaksi belum dipilih."),
  due_date: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal jatuh tempo belum sesuai."),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});

export const debtPaymentSchema = z.object({
  debt_id: z.string().uuid("Catatan utang belum dipilih."),
  amount: z.coerce
    .number({ invalid_type_error: "Nominal pembayaran harus berupa angka." })
    .positive("Nominal pembayaran harus lebih dari Rp0."),
  payment_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pembayaran belum dipilih."),
  note: z.string().trim().max(250, "Catatan maksimal 250 karakter.").optional(),
});
