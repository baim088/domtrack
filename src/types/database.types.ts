export type AccountType = "cash" | "bank" | "e_wallet";
export type TransactionType = "income" | "expense";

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
  created_at: string;
  updated_at: string;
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
    };
    Views: {
      account_balances: {
        Row: AccountBalanceRow;
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
