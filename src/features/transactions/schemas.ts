import { z } from "zod";

export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024; // 5MB
export const RECEIPT_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const transactionSchema = z.object({
  type: z.enum(["income", "expense"], {
    message: "Pilih jenis transaksi.",
  }),
  title: z
    .string()
    .trim()
    .min(1, "Nama transaksi belum diisi.")
    .max(120, "Nama transaksi maksimal 120 karakter."),
  amount: z.coerce
    .number({ message: "Nominal harus berupa angka." })
    .positive("Jumlah uang harus lebih dari Rp0.")
    .max(999999999999, "Nominal terlalu besar."),
  account_id: z.string().uuid("Pilih dompet terlebih dulu."),
  category_id: z.string().uuid("Pilih kategori transaksi."),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal transaksi belum dipilih."),
  note: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional().nullable(),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
