import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useDebts, useDebtPayments, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate } from "@/lib/format";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/debts")({ component: () => <AppLayout><Debts /></AppLayout> });

function Debts() {
  const { data: debts = [] } = useDebts();
  const { data: payments = [] } = useDebtPayments();
  const dm = useMutate("debts");
  const pm = useMutate("debt_payments");
  const [payFor, setPayFor] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState("");

  const logPayment = async (debtId: string) => {
    const amt = parseFloat(payAmt) || 0;
    if (!amt) return;
    const debt = debts.find((d: any) => d.id === debtId);
    await pm.insert.mutateAsync({ debt_id: debtId, amount: amt, date: new Date().toISOString().slice(0,10) });
    await dm.update.mutateAsync({ id: debtId, current_balance: Math.max(0, Number(debt.current_balance) - amt) });
    setPayFor(null); setPayAmt("");
    toast.success("Payment logged");
  };

  const monthsToPayoff = (balance: number, min: number, apr?: number) => {
    if (!min || !balance) return null;
    if (!apr) return Math.ceil(balance / min);
    const r = apr / 100 / 12;
    if (min <= balance * r) return null;
    return Math.ceil(-Math.log(1 - (balance * r) / min) / Math.log(1 + r));
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Debts" subtitle="Track payoff progress" />

      {debts.map((d: any) => {
        const start = Number(d.starting_balance) || 0;
        const curr = Number(d.current_balance) || 0;
        const pct = start > 0 ? Math.round(((start - curr) / start) * 100) : 0;
        const months = monthsToPayoff(curr, Number(d.min_payment), Number(d.apr) || undefined);
        const payoff = months ? (() => { const dt = new Date(); dt.setMonth(dt.getMonth() + months); return dt; })() : null;
        const history = payments.filter((p: any) => p.debt_id === d.id);
        const totalPaid = history.reduce((s: number, p: any) => s + Number(p.amount), 0);

        return (
          <Card key={d.id}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-lg">{d.name}</h3>
              <GoldButton onClick={() => setPayFor(payFor === d.id ? null : d.id)}>Log Payment</GoldButton>
            </div>
            <div className="grid sm:grid-cols-4 gap-3 mb-3 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Current Balance</div>
                <input type="number" step="0.01" defaultValue={curr.toFixed(2)} onBlur={(e) => dm.update.mutate({ id: d.id, current_balance: parseFloat(e.target.value) || 0, starting_balance: Math.max(start, parseFloat(e.target.value) || 0) })}
                  className="w-full mt-1 px-2 py-1 rounded bg-background border border-border" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Min Payment</div>
                <input type="number" step="0.01" defaultValue={Number(d.min_payment).toFixed(2)} onBlur={(e) => dm.update.mutate({ id: d.id, min_payment: parseFloat(e.target.value) || 0 })}
                  className="w-full mt-1 px-2 py-1 rounded bg-background border border-border" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">APR %</div>
                <input type="number" step="0.01" defaultValue={d.apr || ""} onBlur={(e) => dm.update.mutate({ id: d.id, apr: e.target.value ? parseFloat(e.target.value) : null })}
                  className="w-full mt-1 px-2 py-1 rounded bg-background border border-border" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Payoff (min only)</div>
                <div className="font-display font-semibold mt-1">{payoff ? fmtShortDate(payoff) : "—"}</div>
              </div>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden mb-2"><div className="h-full bg-[var(--gold)]" style={{ width: `${pct}%` }} /></div>
            <div className="text-xs text-muted-foreground mb-3">{pct}% paid off · Total paid: {fmt(totalPaid)}</div>

            {payFor === d.id && (
              <div className="flex gap-2 mb-3">
                <input type="number" step="0.01" placeholder="Extra payment" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-background border border-border" />
                <GoldButton onClick={() => logPayment(d.id)}>Save</GoldButton>
              </div>
            )}

            {history.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">Payment history ({history.length})</summary>
                <div className="mt-2 space-y-1">
                  {history.map((p: any) => <div key={p.id} className="flex justify-between py-1"><span>{fmtShortDate(p.date)}</span><span>{fmt(Number(p.amount))}</span></div>)}
                </div>
              </details>
            )}
          </Card>
        );
      })}
    </div>
  );
}
