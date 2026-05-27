import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton, Stat } from "@/components/ui-kit";
import { usePaychecks, useMutate } from "@/lib/queries";
import { fmt, fmtDate } from "@/lib/format";
import { useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/paychecks")({ component: () => <AppLayout><Paychecks /></AppLayout> });

function Paychecks() {
  const { data: pcs = [] } = usePaychecks();
  const m = useMutate("paychecks");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ amount: "", date: new Date().toISOString().slice(0,10), source: "clm", note: "" });

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = pcs.filter((p: any) => p.date >= today);
  const past = pcs.filter((p: any) => p.date < today).slice(-30).reverse();

  const window = (days: number) => {
    const end = new Date(); end.setDate(end.getDate() + days);
    return upcoming.filter((p: any) => new Date(p.date) <= end).reduce((s, p: any) => s + Number(p.amount), 0);
  };

  const add = async () => {
    if (!form.amount) return;
    await m.insert.mutateAsync({
      amount: parseFloat(form.amount), date: form.date, source: form.source,
      note: form.note, is_recurring: false,
    });
    setForm({ amount: "", date: today, source: "clm", note: "" });
    setShowAdd(false);
    toast.success("Income logged");
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Paychecks" subtitle="Recurring and one-time income"
        action={<GoldButton onClick={() => setShowAdd(!showAdd)}><Plus className="inline h-4 w-4 mr-1" />Log Income</GoldButton>} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="Next 30 Days" value={fmt(window(30))} accent />
        <Stat label="Next 60 Days" value={fmt(window(60))} />
        <Stat label="Next 90 Days" value={fmt(window(90))} />
      </div>

      {showAdd && (
        <Card>
          <h3 className="font-display font-semibold mb-3">Log One-Time Income</h3>
          <div className="grid sm:grid-cols-4 gap-3">
            <input type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border">
              <option value="clm">CLM Client Payment</option>
              <option value="gift">Gift</option>
              <option value="tax">Tax Return</option>
              <option value="side">Side Income</option>
              <option value="other">Other</option>
            </select>
            <input placeholder="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
          </div>
          <div className="mt-3"><GoldButton onClick={add}>Save</GoldButton></div>
        </Card>
      )}

      <Card>
        <h3 className="font-display font-semibold mb-3">Upcoming</h3>
        <div className="space-y-1">
          {upcoming.slice(0, 20).map((p: any) => (
            <Row key={p.id} p={p} onUpdate={(patch: any) => m.update.mutate({ id: p.id, ...patch })} onDelete={() => m.remove.mutate(p.id)} />
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="font-display font-semibold mb-3">History</h3>
        <div className="space-y-1">
          {past.length === 0 && <div className="text-sm text-muted-foreground">No past paychecks yet.</div>}
          {past.map((p: any) => (<Row key={p.id} p={p} onUpdate={(patch: any) => m.update.mutate({ id: p.id, ...patch })} onDelete={() => m.remove.mutate(p.id)} />))}
        </div>
      </Card>
    </div>
  );
}

function Row({ p, onUpdate, onDelete }: any) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-0">
      <input type="date" defaultValue={p.date} onBlur={(e) => onUpdate({ date: e.target.value })} className="px-2 py-1 rounded bg-background border border-border text-sm" />
      <input type="number" step="0.01" defaultValue={Number(p.amount).toFixed(2)} onBlur={(e) => onUpdate({ amount: parseFloat(e.target.value) || 0 })} className="w-24 px-2 py-1 rounded bg-background border border-border text-sm" />
      <span className="text-xs text-muted-foreground capitalize flex-1">{p.source} {p.note && `· ${p.note}`}</span>
      <span className="text-xs text-[var(--gold)]">{p.is_recurring ? "Recurring" : "One-time"}</span>
      <button onClick={onDelete} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}
