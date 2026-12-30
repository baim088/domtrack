import { z } from "zod";

export const budgetSchema = z.object({
  category_id: z.string().uuid("Pilih kategori pengeluaran terlebih dulu."),
  period_month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Periode bulan belum dipilih."),
  amount: z.coerce
    .number({ message: "Batas anggaran harus berupa angka." })
    .positive("Batas anggaran harus lebih dari Rp0.")
    .max(999999999999, "Nominal anggaran terlalu besar."),
  warning_threshold: z.coerce
    .number({ message: "Ambang peringatan harus berupa angka." })
    .int()
    .min(50, "Ambang peringatan minimal 50%.")
    .max(100, "Ambang peringatan maksimal 100%.")
    .default(80),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
