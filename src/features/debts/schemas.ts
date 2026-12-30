import { z } from "zod";

export const debtSchema = z.object({
  type: z.enum(["debt", "receivable"]),
  person_name: z
    .string()
    .trim()
    .min(1, "Nama pihak terkait wajib diisi.")
    .max(100, "Nama pihak maksimal 100 karakter."),
  title: z
    .string()
    .trim()
    .min(1, "Keterangan wajib diisi.")
    .max(120, "Keterangan maksimal 120 karakter."),
  total_amount: z.coerce
    .number({ invalid_type_error: "Nominal harus berupa angka." })
    .positive("Nominal harus lebih dari 0."),
  transaction_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal transaksi tidak valid."),
  due_date: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal jatuh tempo tidak valid."),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});

export const debtPaymentSchema = z.object({
  debt_id: z.string().uuid("Catatan utang tidak valid."),
  amount: z.coerce
    .number({ invalid_type_error: "Nominal pembayaran harus berupa angka." })
    .positive("Nominal pembayaran harus lebih dari 0."),
  payment_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pembayaran tidak valid."),
  note: z.string().trim().max(250, "Catatan maksimal 250 karakter.").optional(),
});
