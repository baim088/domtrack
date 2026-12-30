import { z } from "zod";

export const transferSchema = z
  .object({
    from_account_id: z.string().uuid("Pilih akun asal."),
    to_account_id: z.string().uuid("Pilih akun tujuan."),
    amount: z.coerce
      .number({ message: "Nominal transfer harus berupa angka." })
      .positive("Nominal transfer harus lebih dari 0.")
      .max(999999999999, "Nominal terlalu besar."),
    transfer_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid."),
    note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional().nullable(),
  })
  .refine((data) => data.from_account_id !== data.to_account_id, {
    message: "Akun asal dan akun tujuan tidak boleh sama.",
    path: ["to_account_id"],
  });

export type TransferInput = z.infer<typeof transferSchema>;
