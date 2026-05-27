import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton, Stat } from "@/components/ui-kit";
import { useTransactions, useAccounts, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate } from "@/lib/format";
import { useState, useMemo } from "react";
import { Trash2, Plus, Search } from "lucide-react";
import { toast } from "sonner";

const CATS = ["Food", "Bills", "Transport", "Entertainment", "Health", "Other"];

export const Route = createFileRoute("/expenses")({ component: () => <AppLayout><Expenses /></AppLayout> });

function Expenses() {
  const { data: txs = [] } = useTransactions();
  const { data: accounts = [] } = useAccounts();
  const m = useMutate("transactions");
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterAcc, setFilterAcc] = useState("");

  const [form, setForm] = useState({
    amount: "", date: new Date().toISOString().slice(0, 10),
    category: "Food", account_slug: "chase", note: "", type: "expense",
  });

  const filtered = useMemo(() => txs.filter((t: any) => {
    if (filterCat && t.category !== filterCat) return false;
    if (filterAcc && t.account_slug !== filterAcc) return false;
    if (search && !(t.note || "").toLowerCase().includes(search.toLowerCase()) && !t.category.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [txs, search, filterCat, filterAcc]);

  const total = filtered.reduce((s, t: any) => s + (t.type === "income" ? Number(t.amount) : -Number(t.amount)), 0);

  const add = async () => {
    if (!form.amount) return;
    await m.insert.mutateAsync({
      amount: parseFloat(form.amount), date: form.date, category: form.category,
      account_slug: form.account_slug, note: form.note, type: form.type, source: "manual",
    });
    setForm({ ...form, amount: "", note: "" });
    setShowAdd(false);
    toast.success("Transaction logged");
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Expenses Tracker" subtitle={`${filtered.length} transactions`}
        action={<GoldButton onClick={() => setShowAdd(!showAdd)}><Plus className="inline h-4 w-4 mr-1" />Log Transaction</GoldButton>} />

      <Stat label="Running Total (filtered)" value={fmt(total)} accent />

      {showAdd && (
        <Card>
          <div className="grid sm:grid-cols-6 gap-3">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border">
              <option value="expense">Expense</option><option value="income">Income</option>
            </select>
            <input type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border">
              {CATS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={form.account_slug} onChange={(e) => setForm({ ...form, account_slug: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border">
              {accounts.map((a: any) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select>
            <input placeholder="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
          </div>
          <div className="mt-3"><GoldButton onClick={add}>Save</GoldButton></div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-background border border-border">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="flex-1 bg-transparent text-sm focus:outline-none" />
          </div>
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="px-3 py-2 rounded-lg bg-background border border-border text-sm">
            <option value="">All categories</option>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={filterAcc} onChange={(e) => setFilterAcc(e.target.value)} className="px-3 py-2 rounded-lg bg-background border border-border text-sm">
            <option value="">All accounts</option>
            {accounts.map((a: any) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </div>

        <div className="space-y-1">
          {filtered.length === 0 && <div className="text-sm text-muted-foreground py-6 text-center">No transactions match your filters.</div>}
          {filtered.map((t: any) => (
            <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 px-2 border-b border-border last:border-0 hover:bg-accent/5 rounded">
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{t.note || t.category}</div>
                <div className="text-xs text-muted-foreground">{fmtShortDate(t.date)} · {t.category} · {t.account_slug}</div>
              </div>
              <div className={t.type === "income" ? "text-[var(--success)] font-semibold" : "font-semibold"}>{t.type === "income" ? "+" : "-"}{fmt(Number(t.amount))}</div>
              <button onClick={() => m.remove.mutate(t.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
