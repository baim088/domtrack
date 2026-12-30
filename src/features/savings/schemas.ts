import { z } from "zod";

export const savingGoalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama target tabungan belum diisi.")
    .max(100, "Nama target maksimal 100 karakter."),
  target_amount: z.coerce
    .number({ message: "Nominal target harus berupa angka." })
    .positive("Nominal target harus lebih dari Rp0.")
    .max(999999999999, "Nominal target terlalu besar."),
  target_date: z
    .string()
    .trim()
    .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
      message: "Format tanggal target belum sesuai.",
    })
    .transform((val) => (val === "" ? null : val))
    .nullable()
    .optional(),
  icon: z.string().trim().min(1).default("wallet"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Warna target belum sesuai.")
    .default("#B8E6C1"),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional().nullable(),
});

export const savingContributionSchema = z.object({
  goal_id: z.string().uuid("Target tabungan belum dipilih."),
  type: z.enum(["deposit", "withdraw"], {
    message: "Pilih jenis mutasi tabungan.",
  }),
  amount: z.coerce
    .number({ message: "Nominal harus berupa angka." })
    .positive("Nominal harus lebih dari Rp0.")
    .max(999999999999, "Nominal terlalu besar."),
  contribution_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mutasi belum dipilih."),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional().nullable(),
});

export type SavingGoalInput = z.infer<typeof savingGoalSchema>;
export type SavingContributionInput = z.infer<typeof savingContributionSchema>;
