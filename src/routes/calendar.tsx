import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle } from "@/components/ui-kit";
import { useSubscriptions, usePaychecks, useTilt, useAfterpay, useTransactions } from "@/lib/queries";
import { fmt } from "@/lib/format";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/calendar")({ component: () => <AppLayout><CalendarPage /></AppLayout> });

function CalendarPage() {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const { data: subs = [] } = useSubscriptions();
  const { data: pcs = [] } = usePaychecks();
  const { data: tilt = [] } = useTilt();
  const { data: ap = [] } = useAfterpay();
  const { data: txs = [] } = useTransactions();

  const events = useMemo(() => {
    const map: Record<string, { label: string; amount: number; type: string }[]> = {};
    const push = (date: string, ev: any) => { (map[date] = map[date] || []).push(ev); };
    const y = month.getFullYear(), m = month.getMonth();
    subs.filter((s: any) => s.active && s.due_day).forEach((s: any) => {
      push(new Date(y, m, s.due_day).toISOString().slice(0,10), { label: s.name, amount: -Number(s.amount), type: "bill" });
    });
    pcs.forEach((p: any) => { if (p.date.startsWith(`${y}-${String(m+1).padStart(2,"0")}`)) push(p.date, { label: "Paycheck", amount: Number(p.amount), type: "income" }); });
    tilt.forEach((t: any) => (t.repayment_schedule || []).forEach((r: any) => { if (r.date.startsWith(`${y}-${String(m+1).padStart(2,"0")}`)) push(r.date, { label: "TILT repay", amount: -Number(r.amount), type: "tilt" }); }));
    ap.forEach((i: any) => i.payments.forEach((p: any) => { if (p.due.startsWith(`${y}-${String(m+1).padStart(2,"0")}`)) push(p.due, { label: `${i.name}`, amount: -Number(p.amount), type: "afterpay" }); }));
    txs.forEach((t: any) => { if (t.date.startsWith(`${y}-${String(m+1).padStart(2,"0")}`)) push(t.date, { label: t.note || t.category, amount: t.type === "income" ? Number(t.amount) : -Number(t.amount), type: t.type === "income" ? "income" : "bill" }); });
    return map;
  }, [subs, pcs, tilt, ap, txs, month]);

  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const colors: Record<string, string> = { income: "bg-[var(--success)]/20 text-[var(--success)]", bill: "bg-destructive/20 text-destructive", tilt: "bg-[var(--gold)]/20 text-[var(--gold)]", afterpay: "bg-blue-500/20 text-blue-400" };

  return (
    <div className="space-y-6">
      <PageTitle title="Calendar" subtitle={month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        action={<div className="flex gap-2">
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="px-3 py-2 rounded-lg border border-border">← Prev</button>
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="px-3 py-2 rounded-lg border border-border">Next →</button>
        </div>} />

      <Card>
        <div className="grid grid-cols-7 gap-1 text-xs text-muted-foreground mb-2 font-semibold">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="text-center p-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            const date = day ? new Date(month.getFullYear(), month.getMonth(), day).toISOString().slice(0,10) : null;
            const evs = date ? events[date] || [] : [];
            return (
              <div key={i} className={`min-h-[90px] p-1.5 rounded border ${day ? "border-border bg-background/30" : "border-transparent"}`}>
                {day && <div className="text-xs font-semibold mb-1">{day}</div>}
                <div className="space-y-0.5">
                  {evs.slice(0, 3).map((e, j) => (
                    <div key={j} className={`text-[10px] px-1 py-0.5 rounded truncate ${colors[e.type]}`} title={`${e.label} ${fmt(e.amount)}`}>
                      {e.label}
                    </div>
                  ))}
                  {evs.length > 3 && <div className="text-[10px] text-muted-foreground">+{evs.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
