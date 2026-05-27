import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton, Stat } from "@/components/ui-kit";
import { useAfterpay, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate } from "@/lib/format";
import { useState } from "react";
import { Trash2, Check } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/afterpay")({ component: () => <AppLayout><Afterpay /></AppLayout> });

function buildPayments(total: number, purchase: string) {
  const per = +(total / 4).toFixed(2);
  return [0, 14, 28, 42].map((d) => {
    const dt = new Date(purchase + "T00:00:00"); dt.setDate(dt.getDate() + d);
    return { due: dt.toISOString().slice(0,10), amount: per, paid: false };
  });
}

function Afterpay() {
  const { data: items = [] } = useAfterpay();
  const m = useMutate("afterpay_items");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", total: "", purchase_date: new Date().toISOString().slice(0,10) });

  const active = items.filter((i: any) => i.status === "active");
  const completed = items.filter((i: any) => i.status === "completed");
  const totalOwed = active.reduce((s: number, i: any) => s + i.payments.filter((p: any) => !p.paid).reduce((x: number, p: any) => x + Number(p.amount), 0), 0);

  const previewPayments = form.total && form.purchase_date ? buildPayments(parseFloat(form.total) || 0, form.purchase_date) : [];

  const add = async () => {
    if (!form.name || !form.total) return;
    const payments = buildPayments(parseFloat(form.total), form.purchase_date);
    await m.insert.mutateAsync({ name: form.name, total: parseFloat(form.total), purchase_date: form.purchase_date, status: "active", payments });
    setShowAdd(false); setForm({ name: "", total: "", purchase_date: new Date().toISOString().slice(0,10) });
    toast.success("Afterpay added");
  };

  const togglePay = (item: any, idx: number) => {
    const ps = [...item.payments]; ps[idx] = { ...ps[idx], paid: !ps[idx].paid };
    const allPaid = ps.every((p: any) => p.paid);
    m.update.mutate({ id: item.id, payments: ps, status: allPaid ? "completed" : "active" });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Afterpay" subtitle="Split purchases into 4 biweekly payments"
        action={<GoldButton onClick={() => setShowAdd(!showAdd)}>Add Purchase</GoldButton>} />

      <Stat label="Total Owed (Active)" value={fmt(totalOwed)} accent />

      {showAdd && (
        <Card>
          <div className="grid sm:grid-cols-3 gap-3">
            <input placeholder="Item name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="number" step="0.01" placeholder="Total" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
          </div>
          {previewPayments.length > 0 && (
            <div className="mt-3 text-sm space-y-1">
              <div className="text-muted-foreground">Schedule preview:</div>
              {previewPayments.map((p, i) => <div key={i} className="flex justify-between"><span>{fmtShortDate(p.due)}</span><span>{fmt(p.amount)}</span></div>)}
            </div>
          )}
          <div className="mt-3"><GoldButton onClick={add}>Confirm</GoldButton></div>
        </Card>
      )}

      <Card>
        <h3 className="font-display font-semibold mb-3">Active Plans</h3>
        <div className="space-y-3">
          {active.length === 0 && <div className="text-sm text-muted-foreground">No active plans.</div>}
          {active.map((i: any) => (
            <div key={i.id} className="border border-border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="font-medium">{i.name}</div>
                  <div className="text-xs text-muted-foreground">Total {fmt(Number(i.total))} · Purchased {fmtShortDate(i.purchase_date)}</div>
                </div>
                <button onClick={() => m.remove.mutate(i.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="space-y-1">
                {i.payments.map((p: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-sm py-1">
                    <span className="text-muted-foreground">{fmtShortDate(p.due)} {idx === i.payments.length - 1 && "· FINAL"}</span>
                    <span>{fmt(Number(p.amount))}</span>
                    <button onClick={() => togglePay(i, idx)} className={`h-5 w-5 rounded border flex items-center justify-center ${p.paid ? "bg-[var(--success)] border-[var(--success)]" : "border-border"}`}>{p.paid && <Check className="h-3 w-3 text-white" />}</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {completed.length > 0 && (
        <Card>
          <h3 className="font-display font-semibold mb-3">Completed</h3>
          {completed.map((i: any) => (
            <div key={i.id} className="flex justify-between py-2 border-b border-border last:border-0 text-sm">
              <span>{i.name}</span><span className="text-muted-foreground">{fmt(Number(i.total))}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
