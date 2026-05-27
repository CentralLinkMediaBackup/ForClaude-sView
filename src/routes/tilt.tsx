import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useTilt, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate, nextFriday } from "@/lib/format";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Check } from "lucide-react";

export const Route = createFileRoute("/tilt")({ component: () => <AppLayout><Tilt /></AppLayout> });

function buildSchedule(amount: number, plan: string, startFri: Date) {
  const d1 = new Date(startFri);
  if (plan === "A") return [{ date: d1.toISOString().slice(0,10), amount, paid: false }];
  if (plan === "B") {
    const d2 = new Date(d1); d2.setDate(d2.getDate() + 7);
    return [{ date: d1.toISOString().slice(0,10), amount: 216.15, paid: false }, { date: d2.toISOString().slice(0,10), amount: 204.15, paid: false }];
  }
  const arr = [{ date: d1.toISOString().slice(0,10), amount: 116.84, paid: false }];
  for (let i = 1; i <= 3; i++) { const d = new Date(d1); d.setDate(d.getDate() + i * 14); arr.push({ date: d.toISOString().slice(0,10), amount: 104.84, paid: false }); }
  return arr;
}

function Tilt() {
  const { data: tilt = [] } = useTilt();
  const m = useMutate("tilt_entries");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ amount: "400", reason: "", delivery: "instant", plan: "A" });

  const active = tilt.find((t: any) => t.status === "active");
  const used = active ? Number(active.amount) : 0;
  const next = active?.repayment_schedule?.find?.((r: any) => !r.paid);

  const add = async () => {
    const amt = Math.min(parseFloat(form.amount) || 0, 400);
    const fee = form.delivery === "instant" ? 12 : 0;
    const received = amt - fee;
    const fri = nextFriday();
    await m.insert.mutateAsync({
      amount: amt, fee, received_amount: received,
      taken_date: new Date().toISOString().slice(0, 10), reason: form.reason,
      delivery: form.delivery, plan: form.plan, status: "active",
      repayment_schedule: buildSchedule(amt, form.plan, fri),
    });
    setShowAdd(false); setForm({ amount: "400", reason: "", delivery: "instant", plan: "A" });
    toast.success("TILT logged");
  };

  const markPaid = (entry: any, idx: number) => {
    const sched = [...entry.repayment_schedule];
    sched[idx] = { ...sched[idx], paid: true };
    const allPaid = sched.every((s: any) => s.paid);
    m.update.mutate({ id: entry.id, repayment_schedule: sched, status: allPaid ? "repaid" : "active" });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="TILT" subtitle="Credit line up to $400 · 0% APR if repaid next Friday"
        action={<GoldButton onClick={() => setShowAdd(!showAdd)} disabled={!!active}>{active ? "Active TILT in progress" : "Log New TILT"}</GoldButton>} />

      <Card>
        <div className="flex items-center justify-center my-4">
          <div className="relative w-48 h-48">
            <svg viewBox="0 0 100 100" className="-rotate-90">
              <circle cx="50" cy="50" r="42" stroke="var(--muted)" strokeWidth="6" fill="none" />
              <circle cx="50" cy="50" r="42" stroke="var(--gold)" strokeWidth="6" fill="none"
                strokeDasharray={`${(used / 400) * 264} 264`} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-display text-3xl font-bold">{fmt(used)}</div>
              <div className="text-xs text-muted-foreground">of $400</div>
            </div>
          </div>
        </div>
        {next && <div className="text-center text-sm">Next repayment: <span className="text-[var(--gold)] font-semibold">{fmtShortDate(next.date)}</span> · {fmt(Number(next.amount))}</div>}
      </Card>

      {showAdd && (
        <Card>
          <h3 className="font-display font-semibold mb-3">New TILT</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Amount (max $400)</label>
              <input type="number" max="400" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-background border border-border" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Reason</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-background border border-border" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Delivery</label>
              <select value={form.delivery} onChange={(e) => setForm({ ...form, delivery: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-background border border-border">
                <option value="instant">Instant (-$12 fee)</option><option value="standard">Standard (1-2 days, full)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Repayment Plan</label>
              <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-background border border-border">
                <option value="A">A — Full next Friday (0% APR)</option>
                <option value="B">B — 2 payments (35.99% APR)</option>
                <option value="C">C — 4 payments biweekly (35.99% APR)</option>
              </select>
            </div>
          </div>
          <div className="mt-4"><GoldButton onClick={add}>Confirm TILT</GoldButton></div>
        </Card>
      )}

      <Card>
        <h3 className="font-display font-semibold mb-3">History</h3>
        <div className="space-y-3">
          {tilt.map((t: any) => (
            <div key={t.id} className="border border-border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="font-medium">{fmt(Number(t.amount))} · Plan {t.plan} · {t.delivery}</div>
                  <div className="text-xs text-muted-foreground">{fmtShortDate(t.taken_date)} {t.reason && `· ${t.reason}`}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded ${t.status === "active" ? "bg-[var(--gold)] text-[oklch(0.18_0.04_265)]" : "bg-muted text-muted-foreground"}`}>{t.status}</span>
                  <button onClick={() => m.remove.mutate(t.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="space-y-1">
                {(t.repayment_schedule || []).map((r: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm py-1">
                    <span className="text-muted-foreground">{fmtShortDate(r.date)}</span>
                    <span>{fmt(Number(r.amount))}</span>
                    <button onClick={() => markPaid(t, i)} className={`h-5 w-5 rounded border flex items-center justify-center ${r.paid ? "bg-[var(--success)] border-[var(--success)]" : "border-border"}`}>{r.paid && <Check className="h-3 w-3 text-white" />}</button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
