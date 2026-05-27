import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useSavings, useSavingsDeposits, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate } from "@/lib/format";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/savings")({ component: () => <AppLayout><Savings /></AppLayout> });

function Savings() {
  const { data: goals = [] } = useSavings();
  const { data: deposits = [] } = useSavingsDeposits();
  const gm = useMutate("savings_goals");
  const dm = useMutate("savings_deposits");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", target_amount: "", target_date: "", mode: "open" });
  const [depFor, setDepFor] = useState<string | null>(null);
  const [depAmt, setDepAmt] = useState("");

  const add = async () => {
    if (!form.name) return;
    await gm.insert.mutateAsync({
      name: form.name, mode: form.mode,
      target_amount: form.target_amount ? parseFloat(form.target_amount) : null,
      target_date: form.target_date || null, saved: 0,
    });
    setShowAdd(false); setForm({ name: "", target_amount: "", target_date: "", mode: "open" });
    toast.success("Goal created");
  };

  const deposit = async (goalId: string) => {
    const amt = parseFloat(depAmt); if (!amt) return;
    const g = goals.find((x: any) => x.id === goalId);
    await dm.insert.mutateAsync({ goal_id: goalId, amount: amt, date: new Date().toISOString().slice(0,10) });
    await gm.update.mutateAsync({ id: goalId, saved: Number(g.saved) + amt });
    setDepFor(null); setDepAmt("");
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Savings" subtitle="Goals and open-ended pots"
        action={<GoldButton onClick={() => setShowAdd(!showAdd)}>New Goal</GoldButton>} />

      {showAdd && (
        <Card>
          <div className="grid sm:grid-cols-4 gap-3">
            <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="number" step="0.01" placeholder="Target (optional)" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: e.target.value, mode: e.target.value ? "goal" : "open" })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="date" placeholder="Target date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <GoldButton onClick={add}>Create</GoldButton>
          </div>
        </Card>
      )}

      {goals.length === 0 && <Card><div className="text-sm text-muted-foreground">No savings goals yet.</div></Card>}

      {goals.map((g: any) => {
        const saved = Number(g.saved);
        const target = Number(g.target_amount) || 0;
        const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0;
        const weeksLeft = g.target_date ? Math.max(1, Math.ceil((new Date(g.target_date).getTime() - Date.now()) / (7 * 86400000))) : null;
        const perWeek = weeksLeft && target > saved ? (target - saved) / weeksLeft : null;
        const history = deposits.filter((d: any) => d.goal_id === g.id);

        return (
          <Card key={g.id}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-semibold text-lg">{g.name}</h3>
              <div className="flex gap-2">
                <GoldButton onClick={() => setDepFor(depFor === g.id ? null : g.id)}>Deposit</GoldButton>
                <button onClick={() => gm.remove.mutate(g.id)} className="p-2 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="text-sm mb-2">{fmt(saved)} {target > 0 && <span className="text-muted-foreground">of {fmt(target)}</span>}</div>
            {target > 0 && <div className="h-2 bg-muted rounded-full overflow-hidden mb-2"><div className="h-full bg-[var(--gold)]" style={{ width: `${pct}%` }} /></div>}
            {perWeek && <div className="text-xs text-muted-foreground">Save {fmt(perWeek)}/week to hit target by {fmtShortDate(g.target_date)}</div>}

            {depFor === g.id && (
              <div className="mt-3 flex gap-2">
                <input type="number" step="0.01" placeholder="Amount" value={depAmt} onChange={(e) => setDepAmt(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-background border border-border" />
                <GoldButton onClick={() => deposit(g.id)}>Save</GoldButton>
              </div>
            )}

            {history.length > 0 && (
              <details className="text-sm mt-3">
                <summary className="cursor-pointer text-muted-foreground">Deposits ({history.length})</summary>
                <div className="mt-2 space-y-1">
                  {history.map((d: any) => <div key={d.id} className="flex justify-between py-1"><span>{fmtShortDate(d.date)}</span><span>{fmt(Number(d.amount))}</span></div>)}
                </div>
              </details>
            )}
          </Card>
        );
      })}
    </div>
  );
}
