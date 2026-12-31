export type AccountType = "cash" | "bank" | "e_wallet";
export type TransactionType = "income" | "expense";
export type ContributionType = "deposit" | "withdraw";
export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";
export type DebtType = "debt" | "receivable";
export type DebtStatus = "unpaid" | "partial" | "paid";
export type WishlistPriority = "low" | "medium" | "high";
export type ThemePreference = "light" | "dark" | "system";
export type DateFormatPreference = "dd MMM yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd";
export type NotificationKind =
  | "budget_warning"
  | "budget_exceeded"
  | "overspend_deficit"
  | "overspend_spike"
  | "recurring_due"
  | "debt_due"
  | "debt_overdue"
  | "saving_goal_reminder"
  | "saving_goal_completed";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
};

export type AccountRow = {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  initial_balance: number;
  icon: string;
  color: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type AccountBalanceRow = AccountRow & {
  total_income: number;
  total_expense: number;
  total_transfer_in: number;
  total_transfer_out: number;
  current_balance: number;
  activity_count: number;
};

export type CategoryRow = {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type TransactionRow = {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string;
  type: TransactionType;
  amount: number;
  transaction_date: string;
  title: string;
  note: string | null;
  receipt_path: string | null;
  recurring_id?: string | null;
  recurring_occurrence_date?: string | null;
  created_at: string;
  updated_at: string;
};

export type RecurringTransactionRow = {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string;
  type: TransactionType;
  title: string;
  amount: number;
  frequency: RecurringFrequency;
  start_date: string;
  end_date: string | null;
  next_run_date: string;
  last_run_date: string | null;
  is_active: boolean;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type RecurringTransactionWithRelations = RecurringTransactionRow & {
  account: Pick<AccountRow, "id" | "name" | "type" | "icon" | "color"> | null;
  category: Pick<CategoryRow, "id" | "name" | "type" | "icon" | "color"> | null;
  generated_count: number;
  generated_transactions: Array<{
    id: string;
    transaction_date: string;
    amount: number;
    title: string;
  }>;
  due_dates: string[];
};

export type TransactionWithRelations = TransactionRow & {
  account: Pick<AccountRow, "id" | "name" | "type" | "icon" | "color"> | null;
  category: Pick<CategoryRow, "id" | "name" | "type" | "icon" | "color"> | null;
  receipt_signed_url?: string | null;
};

export type TransferRow = {
  id: string;
  user_id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  transfer_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type TransferWithAccounts = TransferRow & {
  from_account: Pick<AccountRow, "id" | "name" | "type" | "icon" | "color"> | null;
  to_account: Pick<AccountRow, "id" | "name" | "type" | "icon" | "color"> | null;
};

export type BudgetRow = {
  id: string;
  user_id: string;
  category_id: string;
  period_month: string;
  amount: number;
  warning_threshold: number;
  created_at: string;
  updated_at: string;
};

export type BudgetWithProgress = BudgetRow & {
  category: Pick<CategoryRow, "id" | "name" | "icon" | "color" | "is_archived"> | null;
  spent_amount: number;
  remaining_amount: number;
  percentage: number;
  status: "safe" | "warning" | "exceeded";
};

export type SavingsGoalRow = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  icon: string;
  color: string;
  note: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsGoalProgressRow = SavingsGoalRow & {
  total_deposit: number;
  total_withdraw: number;
  current_amount: number;
  remaining_amount: number;
  contribution_count: number;
};

export type SavingsContributionRow = {
  id: string;
  user_id: string;
  goal_id: string;
  type: ContributionType;
  amount: number;
  contribution_date: string;
  note: string | null;
  created_at: string;
};

export type DebtRow = {
  id: string;
  user_id: string;
  type: DebtType;
  person_name: string;
  title: string;
  total_amount: number;
  transaction_date: string;
  due_date: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type DebtPaymentRow = {
  id: string;
  user_id: string;
  debt_id: string;
  amount: number;
  payment_date: string;
  note: string | null;
  created_at: string;
};

export type DebtProgressRow = DebtRow & {
  paid_amount: number;
  remaining_amount: number;
  payment_count: number;
  status: DebtStatus;
};

export type WishlistRow = {
  id: string;
  user_id: string;
  name: string;
  estimated_price: number;
  priority: WishlistPriority;
  product_url: string | null;
  target_date: string | null;
  savings_goal_id: string | null;
  is_purchased: boolean;
  purchased_at: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  dedupe_key: string;
  kind: NotificationKind;
  title: string;
  message: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

export type UserPreferencesRow = {
  user_id: string;
  theme: ThemePreference;
  date_format: DateFormatPreference;
  currency: string;
  notify_budget: boolean;
  notify_recurring: boolean;
  notify_debt: boolean;
  notify_savings: boolean;
  gamification_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type QuestId =
  | "log_5_tx"
  | "active_budget"
  | "savings_deposit"
  | "no_spend_3_days"
  | "budget_safe";

export type UserQuestClaimRow = {
  id: string;
  user_id: string;
  quest_key: string;
  month_key: string;
  quest_id: QuestId;
  points: number;
  claimed_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          currency?: string;
        };
        Update: {
          full_name?: string | null;
          avatar_url?: string | null;
          currency?: string;
        };
        Relationships: [];
      };
      accounts: {
        Row: AccountRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: AccountType;
          initial_balance?: number;
          icon?: string;
          color?: string;
          is_archived?: boolean;
        };
        Update: {
          name?: string;
          type?: AccountType;
          initial_balance?: number;
          icon?: string;
          color?: string;
          is_archived?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: TransactionType;
          icon?: string;
          color?: string;
          is_archived?: boolean;
        };
        Update: {
          name?: string;
          type?: TransactionType;
          icon?: string;
          color?: string;
          is_archived?: boolean;
        };
        Relationships: [];
      };
      transactions: {
        Row: TransactionRow;
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          category_id: string;
          type: TransactionType;
          amount: number;
          transaction_date?: string;
          title: string;
          note?: string | null;
          receipt_path?: string | null;
          recurring_id?: string | null;
          recurring_occurrence_date?: string | null;
        };
        Update: {
          account_id?: string;
          category_id?: string;
          type?: TransactionType;
          amount?: number;
          transaction_date?: string;
          title?: string;
          note?: string | null;
          receipt_path?: string | null;
          recurring_id?: string | null;
          recurring_occurrence_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      transfers: {
        Row: TransferRow;
        Insert: {
          id?: string;
          user_id: string;
          from_account_id: string;
          to_account_id: string;
          amount: number;
          transfer_date?: string;
          note?: string | null;
        };
        Update: {
          from_account_id?: string;
          to_account_id?: string;
          amount?: number;
          transfer_date?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transfers_from_account_id_fkey";
            columns: ["from_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transfers_to_account_id_fkey";
            columns: ["to_account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      budgets: {
        Row: BudgetRow;
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          period_month: string;
          amount: number;
          warning_threshold?: number;
        };
        Update: {
          category_id?: string;
          period_month?: string;
          amount?: number;
          warning_threshold?: number;
        };
        Relationships: [
          {
            foreignKeyName: "budgets_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      savings_goals: {
        Row: SavingsGoalRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          target_amount: number;
          target_date?: string | null;
          icon?: string;
          color?: string;
          note?: string | null;
          is_archived?: boolean;
        };
        Update: {
          name?: string;
          target_amount?: number;
          target_date?: string | null;
          icon?: string;
          color?: string;
          note?: string | null;
          is_archived?: boolean;
        };
        Relationships: [];
      };
      recurring_transactions: {
        Row: RecurringTransactionRow;
        Insert: {
          id?: string;
          user_id: string;
          account_id: string;
          category_id: string;
          type: TransactionType;
          title: string;
          amount: number;
          frequency: RecurringFrequency;
          start_date: string;
          end_date?: string | null;
          next_run_date: string;
          last_run_date?: string | null;
          is_active?: boolean;
          note?: string | null;
        };
        Update: {
          account_id?: string;
          category_id?: string;
          type?: TransactionType;
          title?: string;
          amount?: number;
          frequency?: RecurringFrequency;
          start_date?: string;
          end_date?: string | null;
          next_run_date?: string;
          last_run_date?: string | null;
          is_active?: boolean;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recurring_transactions_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recurring_transactions_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      savings_contributions: {
        Row: SavingsContributionRow;
        Insert: {
          id?: string;
          user_id: string;
          goal_id: string;
          type: ContributionType;
          amount: number;
          contribution_date?: string;
          note?: string | null;
        };
        Update: {
          type?: ContributionType;
          amount?: number;
          contribution_date?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "savings_contributions_goal_id_fkey";
            columns: ["goal_id"];
            isOneToOne: false;
            referencedRelation: "savings_goals";
            referencedColumns: ["id"];
          },
        ];
      };
      debts: {
        Row: DebtRow;
        Insert: {
          id?: string;
          user_id: string;
          type: DebtType;
          person_name: string;
          title: string;
          total_amount: number;
          transaction_date?: string;
          due_date?: string | null;
          note?: string | null;
        };
        Update: {
          type?: DebtType;
          person_name?: string;
          title?: string;
          total_amount?: number;
          transaction_date?: string;
          due_date?: string | null;
          note?: string | null;
        };
        Relationships: [];
      };
      debt_payments: {
        Row: DebtPaymentRow;
        Insert: {
          id?: string;
          user_id: string;
          debt_id: string;
          amount: number;
          payment_date?: string;
          note?: string | null;
        };
        Update: {
          amount?: number;
          payment_date?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "debt_payments_debt_id_fkey";
            columns: ["debt_id"];
            isOneToOne: false;
            referencedRelation: "debts";
            referencedColumns: ["id"];
          },
        ];
      };
      wishlists: {
        Row: WishlistRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          estimated_price: number;
          priority?: WishlistPriority;
          product_url?: string | null;
          target_date?: string | null;
          savings_goal_id?: string | null;
          is_purchased?: boolean;
          purchased_at?: string | null;
          note?: string | null;
        };
        Update: {
          name?: string;
          estimated_price?: number;
          priority?: WishlistPriority;
          product_url?: string | null;
          target_date?: string | null;
          savings_goal_id?: string | null;
          is_purchased?: boolean;
          purchased_at?: string | null;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_savings_goal_id_fkey";
            columns: ["savings_goal_id"];
            isOneToOne: false;
            referencedRelation: "savings_goals";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: NotificationRow;
        Insert: {
          id?: string;
          user_id: string;
          dedupe_key: string;
          kind: NotificationKind;
          title: string;
          message: string;
          href?: string | null;
          is_read?: boolean;
        };
        Update: {
          is_read?: boolean;
          title?: string;
          message?: string;
          href?: string | null;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: UserPreferencesRow;
        Insert: {
          user_id: string;
          theme?: ThemePreference;
          date_format?: DateFormatPreference;
          currency?: string;
          notify_budget?: boolean;
          notify_recurring?: boolean;
          notify_debt?: boolean;
          notify_savings?: boolean;
          gamification_enabled?: boolean;
        };
        Update: {
          theme?: ThemePreference;
          date_format?: DateFormatPreference;
          currency?: string;
          notify_budget?: boolean;
          notify_recurring?: boolean;
          notify_debt?: boolean;
          notify_savings?: boolean;
          gamification_enabled?: boolean;
        };
        Relationships: [];
      };
      user_quest_claims: {
        Row: UserQuestClaimRow;
        Insert: {
          id?: string;
          user_id: string;
          quest_key: string;
          month_key: string;
          quest_id: QuestId;
          points: number;
          claimed_at?: string;
        };
        Update: {
          points?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      account_balances: {
        Row: AccountBalanceRow;
        Relationships: [];
      };
      savings_goal_progress: {
        Row: SavingsGoalProgressRow;
        Relationships: [];
      };
      debt_progress: {
        Row: DebtProgressRow;
        Relationships: [];
      };
    };
    Functions: {
      check_registered_email: {
        Args: {
          target_email: string;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
