import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardTitle, Stat, PageTitle } from "@/components/ui-kit";
import { useAccounts, useTransactions, useSubscriptions, usePaychecks, useTilt, useEarnin, useAfterpay } from "@/lib/queries";
import { fmt, fmtShortDate } from "@/lib/format";
import { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle, TrendingUp, TrendingDown, Calendar } from "lucide-react";

export const Route = createFileRoute("/")({ component: () => <AppLayout><Dashboard /></AppLayout> });

const CATEGORY_COLORS: Record<string, string> = {
  Food: "var(--chart-1)", Bills: "var(--chart-2)", Transport: "var(--chart-3)",
  Entertainment: "var(--chart-4)", Health: "var(--chart-5)", Other: "var(--chart-6)",
};

function Dashboard() {
  const { data: accounts = [] } = useAccounts();
  const { data: txs = [] } = useTransactions();
  const { data: subs = [] } = useSubscriptions();
  const { data: pcs = [] } = usePaychecks();
  const { data: tilt = [] } = useTilt();
  const { data: earnin = [] } = useEarnin();
  const { data: afterpay = [] } = useAfterpay();

  const balance = accounts.reduce((s, a: any) => s + Number(a.balance || 0), 0);
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const nextPaycheck = useMemo(() => pcs.find((p: any) => new Date(p.date) >= today), [pcs, today]);

  const monthIncome = useMemo(() => {
    const fromPcs = pcs.filter((p: any) => { const d = new Date(p.date); return d >= monthStart && d <= monthEnd; }).reduce((s, p: any) => s + Number(p.amount), 0);
    const fromTxs = txs.filter((t: any) => t.type === "income" && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd).reduce((s, t: any) => s + Number(t.amount), 0);
    return fromPcs + fromTxs;
  }, [pcs, txs, monthStart, monthEnd]);

  const monthOutgoing = useMemo(() => {
    const fromTxs = txs.filter((t: any) => t.type === "expense" && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd).reduce((s, t: any) => s + Number(t.amount), 0);
    const fromSubs = subs.reduce((s, x: any) => s + Number(x.amount || 0), 0);
    return fromTxs + fromSubs;
  }, [txs, subs, monthStart, monthEnd]);

  const projectedRollover = balance + monthIncome - monthOutgoing;

  const spendingByCat = useMemo(() => {
    const map: Record<string, number> = { Food: 0, Bills: 0, Transport: 0, Entertainment: 0, Health: 0, Other: 0 };
    txs.filter((t: any) => t.type === "expense" && new Date(t.date) >= monthStart).forEach((t: any) => {
      const k = map[t.category] !== undefined ? t.category : "Other";
      map[k] += Number(t.amount);
    });
    return Object.entries(map).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [txs, monthStart]);

  const upcoming7 = useMemo(() => {
    const week = new Date(); week.setDate(week.getDate() + 7);
    const items: { date: string; label: string; amount: number; type: string }[] = [];
    subs.filter((s: any) => s.active && s.due_day).forEach((s: any) => {
      const d = new Date(today.getFullYear(), today.getMonth(), s.due_day);
      if (d >= today && d <= week) items.push({ date: d.toISOString(), label: s.name, amount: -Number(s.amount), type: "bill" });
    });
    pcs.filter((p: any) => { const d = new Date(p.date); return d >= today && d <= week; })
      .forEach((p: any) => items.push({ date: p.date, label: "Paycheck", amount: Number(p.amount), type: "income" }));
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [subs, pcs, today]);

  const activeTilt = tilt.find((t: any) => t.status === "active");
  const tiltUsed = activeTilt ? Number(activeTilt.amount) : 0;
  const tiltMax = 400;
  const nextTiltRepay = activeTilt?.repayment_schedule?.find?.((r: any) => !r.paid);

  const cycle = earnin[0];
  const cycleTaken = cycle ? Object.values(cycle.withdrawals || {}).filter((w: any) => w.taken).length : 0;

  const recent = txs.slice(0, 10);

  // Naive negative-balance projection: balance - bills next 14 days
  let proj = balance;
  let negative = false;
  for (let i = 1; i <= 14; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    subs.filter((s: any) => s.active && s.due_day === d.getDate()).forEach((s: any) => proj -= Number(s.amount));
    pcs.filter((p: any) => p.date === d.toISOString().slice(0, 10)).forEach((p: any) => proj += Number(p.amount));
    if (proj < 0) { negative = true; break; }
  }

  return (
    <div className="space-y-6">
      <PageTitle title="Dashboard" subtitle={`Welcome back, Zack — ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}`} />

      {negative && (
        <div className="glass glow-warning rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <div>
            <div className="font-display font-semibold text-destructive">Projected negative balance ahead</div>
            <div className="text-xs text-muted-foreground">Your balance may go negative within the next 14 days based on upcoming bills.</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Current Balance" value={fmt(balance)} accent hint="Across all accounts" />
        <Stat label="Next Paycheck" value={nextPaycheck ? fmt(Number(nextPaycheck.amount)) : "—"} hint={nextPaycheck ? fmtShortDate(nextPaycheck.date) : "None scheduled"} />
        <Stat label="Month Income" value={fmt(monthIncome)} />
        <Stat label="Month Outgoing" value={fmt(monthOutgoing)} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <CardTitle>Net This Month</CardTitle>
            {monthIncome - monthOutgoing >= 0 ? <TrendingUp className="h-4 w-4 text-[var(--success)]" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
          </div>
          <div className={`font-display text-3xl font-bold ${monthIncome - monthOutgoing >= 0 ? "text-[var(--success)]" : "text-destructive"}`}>
            {fmt(monthIncome - monthOutgoing)}
          </div>
        </Card>
        <Card>
          <CardTitle>Projected Rollover</CardTitle>
          <div className="font-display text-3xl font-bold text-[var(--gold)]">{fmt(projectedRollover)}</div>
          <div className="text-xs text-muted-foreground mt-1">Estimated balance at end of month</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardTitle>Spending Breakdown</CardTitle>
          {spendingByCat.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No expenses yet this month. Log some in the Expenses tab.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={spendingByCat} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={3}>
                    {spendingByCat.map((e) => <Cell key={e.name} fill={CATEGORY_COLORS[e.name]} />)}
                  </Pie>
                  <Tooltip formatter={(v: any) => fmt(Number(v))} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>TILT Status</CardTitle>
          <div className="flex items-center justify-center my-3">
            <div className="relative w-32 h-32">
              <svg viewBox="0 0 100 100" className="-rotate-90">
                <circle cx="50" cy="50" r="42" stroke="var(--muted)" strokeWidth="8" fill="none" />
                <circle cx="50" cy="50" r="42" stroke="var(--gold)" strokeWidth="8" fill="none"
                  strokeDasharray={`${(tiltUsed / tiltMax) * 264} 264`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display font-bold text-lg">{fmt(tiltUsed)}</div>
                <div className="text-[10px] text-muted-foreground">of {fmt(tiltMax)}</div>
              </div>
            </div>
          </div>
          {nextTiltRepay && (
            <div className="text-xs text-center text-muted-foreground">Next repayment: <span className="text-[var(--gold)] font-semibold">{fmtShortDate(nextTiltRepay.date)}</span> · {fmt(Number(nextTiltRepay.amount))}</div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardTitle>Upcoming (Next 7 Days)</CardTitle>
          <div className="space-y-2">
            {upcoming7.length === 0 && <div className="text-sm text-muted-foreground">Nothing scheduled.</div>}
            {upcoming7.map((u, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                <div>
                  <div className="font-medium">{u.label}</div>
                  <div className="text-xs text-muted-foreground">{fmtShortDate(u.date)}</div>
                </div>
                <div className={u.amount >= 0 ? "text-[var(--success)] font-semibold" : "text-destructive font-semibold"}>
                  {u.amount >= 0 ? "+" : ""}{fmt(u.amount)}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>Earn In — This Cycle</CardTitle>
          {cycle ? (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Withdrawals taken</span><span className="font-semibold">{cycleTaken} / 4</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Repayment</span><span className="font-semibold text-destructive">-{fmt(Number(cycle.repayment_amount))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Repayment date</span><span className="font-semibold">{fmtShortDate(cycle.repayment_date)}</span></div>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-[var(--gold)]" style={{ width: `${(cycleTaken / 4) * 100}%` }} />
              </div>
            </div>
          ) : <div className="text-sm text-muted-foreground">No active Earn In cycle. Start one in the Earn In tab.</div>}
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          {recent.length === 0 && <div className="text-sm text-muted-foreground">No transactions yet.</div>}
          {recent.map((t: any) => (
            <div key={t.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
              <div>
                <div className="font-medium">{t.note || t.category}</div>
                <div className="text-xs text-muted-foreground">{t.category} · {fmtShortDate(t.date)} · {t.account_slug || "—"}</div>
              </div>
              <div className={t.type === "income" ? "text-[var(--success)] font-semibold" : "text-foreground"}>
                {t.type === "income" ? "+" : "-"}{fmt(Number(t.amount))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
