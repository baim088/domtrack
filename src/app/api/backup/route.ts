import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sesi kamu sudah berakhir. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  const [
    accountsRes,
    categoriesRes,
    savingsGoalsRes,
    recurringRes,
    transactionsRes,
    transfersRes,
    budgetsRes,
    savingsContribRes,
    debtsRes,
    debtPaymentsRes,
    wishlistsRes,
  ] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, type, initial_balance, icon, color, is_archived")
      .eq("user_id", user.id),
    supabase
      .from("categories")
      .select("id, name, type, icon, color, is_archived")
      .eq("user_id", user.id),
    supabase
      .from("savings_goals")
      .select("id, name, target_amount, target_date, icon, color, note, is_archived")
      .eq("user_id", user.id),
    supabase
      .from("recurring_transactions")
      .select(
        "id, account_id, category_id, type, title, amount, frequency, start_date, end_date, next_run_date, last_run_date, is_active, note"
      )
      .eq("user_id", user.id),
    supabase
      .from("transactions")
      .select(
        "id, account_id, category_id, type, amount, transaction_date, title, note, receipt_path, recurring_id, recurring_occurrence_date"
      )
      .eq("user_id", user.id),
    supabase
      .from("transfers")
      .select("id, from_account_id, to_account_id, amount, transfer_date, note")
      .eq("user_id", user.id),
    supabase
      .from("budgets")
      .select("id, category_id, period_month, amount, warning_threshold")
      .eq("user_id", user.id),
    supabase
      .from("savings_contributions")
      .select("id, goal_id, type, amount, contribution_date, note")
      .eq("user_id", user.id),
    supabase
      .from("debts")
      .select("id, type, person_name, title, total_amount, transaction_date, due_date, note")
      .eq("user_id", user.id),
    supabase
      .from("debt_payments")
      .select("id, debt_id, amount, payment_date, note")
      .eq("user_id", user.id),
    supabase
      .from("wishlists")
      .select(
        "id, name, estimated_price, priority, product_url, target_date, savings_goal_id, is_purchased, purchased_at, note"
      )
      .eq("user_id", user.id),
  ]);

  const payload = {
    app: "DomTrack",
    version: 1,
    exported_at: new Date().toISOString(),
    data: {
      accounts: accountsRes.error ? [] : (accountsRes.data ?? []),
      categories: categoriesRes.error ? [] : (categoriesRes.data ?? []),
      savings_goals: savingsGoalsRes.error ? [] : (savingsGoalsRes.data ?? []),
      recurring_transactions: recurringRes.error ? [] : (recurringRes.data ?? []),
      transactions: transactionsRes.error ? [] : (transactionsRes.data ?? []),
      transfers: transfersRes.error ? [] : (transfersRes.data ?? []),
      budgets: budgetsRes.error ? [] : (budgetsRes.data ?? []),
      savings_contributions: savingsContribRes.error ? [] : (savingsContribRes.data ?? []),
      debts: debtsRes.error ? [] : (debtsRes.data ?? []),
      debt_payments: debtPaymentsRes.error ? [] : (debtPaymentsRes.data ?? []),
      wishlists: wishlistsRes.error ? [] : (wishlistsRes.data ?? []),
    },
  };

  const fileName = `domtrack-backup-${todayISO()}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
