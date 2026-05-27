import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase as _sb } from "@/integrations/supabase/client";
import { useEffect } from "react";
const supabase: any = _sb;

const keys = {
  profile: ["profile"] as const,
  accounts: ["accounts"] as const,
  transactions: ["transactions"] as const,
  subscriptions: ["subscriptions"] as const,
  paychecks: ["paychecks"] as const,
  debts: ["debts"] as const,
  debtPayments: ["debt_payments"] as const,
  tilt: ["tilt_entries"] as const,
  earnin: ["earnin_cycles"] as const,
  afterpay: ["afterpay_items"] as const,
  savings: ["savings_goals"] as const,
  savingsDeposits: ["savings_deposits"] as const,
};

function useTable<T>(table: string, key: readonly string[], orderBy = "created_at", asc = false) {
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel(`rt-${table}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => {
        qc.invalidateQueries({ queryKey: key });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc, table, key]);
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").order(orderBy, { ascending: asc });
      if (error) throw error;
      return (data || []) as T[];
    },
  });
}

export const useProfile = () => {
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel(`rt-profiles-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => qc.invalidateQueries({ queryKey: keys.profile }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return useQuery({
    queryKey: keys.profile,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useAccounts = () => useTable<any>("accounts", keys.accounts, "sort_order", true);
export const useTransactions = () => useTable<any>("transactions", keys.transactions, "date", false);
export const useSubscriptions = () => useTable<any>("subscriptions", keys.subscriptions, "sort_order", true);
export const usePaychecks = () => useTable<any>("paychecks", keys.paychecks, "date", true);
export const useDebts = () => useTable<any>("debts", keys.debts, "created_at", true);
export const useDebtPayments = () => useTable<any>("debt_payments", keys.debtPayments, "date", false);
export const useTilt = () => useTable<any>("tilt_entries", keys.tilt, "taken_date", false);
export const useEarnin = () => useTable<any>("earnin_cycles", keys.earnin, "week_start", false);
export const useAfterpay = () => useTable<any>("afterpay_items", keys.afterpay, "purchase_date", false);
export const useSavings = () => useTable<any>("savings_goals", keys.savings, "created_at", true);
export const useSavingsDeposits = () => useTable<any>("savings_deposits", keys.savingsDeposits, "date", false);

export function useMutate(table: string) {
  const qc = useQueryClient();
  return {
    insert: useMutation({
      mutationFn: async (row: any) => {
        const { error } = await supabase.from(table).insert(row);
        if (error) throw error;
      },
      onSuccess: () => qc.invalidateQueries(),
    }),
    update: useMutation({
      mutationFn: async ({ id, ...patch }: any) => {
        const { error } = await supabase.from(table).update(patch).eq("id", id);
        if (error) throw error;
      },
      onSuccess: () => qc.invalidateQueries(),
    }),
    remove: useMutation({
      mutationFn: async (id: string) => {
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (error) throw error;
      },
      onSuccess: () => qc.invalidateQueries(),
    }),
  };
}
