import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/utils";

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  date_format: z.enum(["dd MMM yyyy", "dd/MM/yyyy", "yyyy-MM-dd"]),
  notify_budget: z.boolean(),
  notify_recurring: z.boolean(),
  notify_debt: z.boolean(),
  notify_savings: z.boolean(),
  gamification_enabled: z.boolean(),
});

export const changePasswordSchema = z
  .object({
    new_password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter, ya.")
      .max(100, "Kata sandi terlalu panjang."),
    confirm_password: z.string().min(1, "Konfirmasi kata sandi belum diisi."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Konfirmasi kata sandi belum cocok nih.",
  });

const uuidStr = z.string().uuid();
const isoDateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoMonthStr = z.string().regex(/^\d{4}-\d{2}$/);
const numAmount = z.coerce.number().finite();

export const backupPayloadSchema = z.object({
  app: z.literal("DomTrack"),
  version: z.literal(1),
  exported_at: z.string().min(1),
  data: z.object({
    accounts: z
      .array(
        z.object({
          id: uuidStr,
          name: z.string().min(1),
          type: z.enum(["cash", "bank", "e_wallet"]),
          initial_balance: numAmount,
          icon: z.string().default("wallet"),
          color: z.string().default("#8EC5E8"),
          is_archived: z.boolean().default(false),
        })
      )
      .default([]),
    categories: z
      .array(
        z.object({
          id: uuidStr,
          name: z.string().min(1),
          type: z.enum(["income", "expense"]),
          icon: z.string().default("tag"),
          color: z.string().default("#F29A82"),
          is_archived: z.boolean().default(false),
        })
      )
      .default([]),
    savings_goals: z
      .array(
        z.object({
          id: uuidStr,
          name: z.string().min(1),
          target_amount: numAmount.positive(),
          target_date: isoDateStr.nullable().optional(),
          icon: z.string().default("piggy-bank"),
          color: z.string().default("#8CD1B3"),
          note: z.string().nullable().optional(),
          is_archived: z.boolean().default(false),
        })
      )
      .default([]),
    recurring_transactions: z
      .array(
        z.object({
          id: uuidStr,
          account_id: uuidStr,
          category_id: uuidStr,
          type: z.enum(["income", "expense"]),
          title: z.string().min(1),
          amount: numAmount.positive(),
          frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
          start_date: isoDateStr,
          end_date: isoDateStr.nullable().optional(),
          next_run_date: isoDateStr,
          last_run_date: isoDateStr.nullable().optional(),
          is_active: z.boolean().default(true),
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
    transactions: z
      .array(
        z.object({
          id: uuidStr,
          account_id: uuidStr,
          category_id: uuidStr,
          type: z.enum(["income", "expense"]),
          amount: numAmount.positive(),
          transaction_date: isoDateStr,
          title: z.string().min(1),
          note: z.string().nullable().optional(),
          receipt_path: z.string().nullable().optional(),
          recurring_id: uuidStr.nullable().optional(),
          recurring_occurrence_date: isoDateStr.nullable().optional(),
        })
      )
      .default([]),
    transfers: z
      .array(
        z.object({
          id: uuidStr,
          from_account_id: uuidStr,
          to_account_id: uuidStr,
          amount: numAmount.positive(),
          transfer_date: isoDateStr,
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
    budgets: z
      .array(
        z.object({
          id: uuidStr,
          category_id: uuidStr,
          period_month: isoMonthStr,
          amount: numAmount.positive(),
          warning_threshold: z.coerce.number().min(50).max(100).default(80),
        })
      )
      .default([]),
    savings_contributions: z
      .array(
        z.object({
          id: uuidStr,
          goal_id: uuidStr,
          type: z.enum(["deposit", "withdraw"]),
          amount: numAmount.positive(),
          contribution_date: isoDateStr,
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
    debts: z
      .array(
        z.object({
          id: uuidStr,
          type: z.enum(["debt", "receivable"]),
          person_name: z.string().min(1),
          title: z.string().min(1),
          total_amount: numAmount.positive(),
          transaction_date: isoDateStr,
          due_date: isoDateStr.nullable().optional(),
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
    debt_payments: z
      .array(
        z.object({
          id: uuidStr,
          debt_id: uuidStr,
          amount: numAmount.positive(),
          payment_date: isoDateStr,
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
    wishlists: z
      .array(
        z.object({
          id: uuidStr,
          name: z.string().min(1),
          estimated_price: numAmount.positive(),
          priority: z.enum(["low", "medium", "high"]).default("medium"),
          product_url: z
            .string()
            .nullable()
            .optional()
            .transform((val) => (val && isSafeHttpUrl(val) ? val.trim() : null)),
          target_date: isoDateStr.nullable().optional(),
          savings_goal_id: uuidStr.nullable().optional(),
          is_purchased: z.boolean().default(false),
          purchased_at: isoDateStr.nullable().optional(),
          note: z.string().nullable().optional(),
        })
      )
      .default([]),
  }),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;
