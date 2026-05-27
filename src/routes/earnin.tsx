import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useEarnin, useAccounts, useMutate } from "@/lib/queries";
import { fmt, fmtShortDate, nextFriday } from "@/lib/format";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/earnin")({ component: () => <AppLayout><Earnin /></AppLayout> });

const DAYS = [{ k: "fri", label: "Friday" }, { k: "sat", label: "Saturday" }, { k: "sun", label: "Sunday" }, { k: "mon", label: "Monday" }];

function Earnin() {
  const { data: cycles = [] } = useEarnin();
  const { data: accounts = [] } = useAccounts();
  const m = useMutate("earnin_cycles");
  const balance = accounts.reduce((s, a: any) => s + Number(a.balance || 0), 0);

  const current = cycles[0];

  const startCycle = async () => {
    const fri = nextFriday();
    const repay = new Date(fri); repay.setDate(repay.getDate() + 7);
    await m.insert.mutateAsync({ week_start: fri.toISOString().slice(0,10), repayment_date: repay.toISOString().slice(0,10) });
    toast.success("New cycle started");
  };

  const toggleDay = (k: string) => {
    if (!current) return;
    const w = { ...current.withdrawals, [k]: { ...current.withdrawals[k], taken: !current.withdrawals[k].taken } };
    m.update.mutate({ id: current.id, withdrawals: w });
  };

  const taken = current ? Object.values<any>(current.withdrawals).filter((w) => w.taken).reduce((s, w) => s + Number(w.amount), 0) : 0;
  const monBlock = current?.withdrawals?.mon;
  const monWarning = monBlock && !monBlock.taken && (balance + Number(monBlock.amount) - Number(current.repayment_amount)) < 0;

  return (
    <div className="space-y-6">
      <PageTitle title="Earn In" subtitle="Cash advance cycle tied to payday"
        action={!current ? <GoldButton onClick={startCycle}>Start New Cycle</GoldButton> : undefined} />

      {current ? (
        <>
          <Card>
            <div className="grid sm:grid-cols-3 gap-4 mb-4">
              <div><div className="text-xs uppercase text-muted-foreground">Cycle Start</div><div className="font-display font-semibold">{fmtShortDate(current.week_start)}</div></div>
              <div><div className="text-xs uppercase text-muted-foreground">Repayment</div><div className="font-display font-semibold">{fmtShortDate(current.repayment_date)}</div></div>
              <div><div className="text-xs uppercase text-muted-foreground">Total Repay</div><div className="font-display font-semibold text-destructive">-{fmt(Number(current.repayment_amount))}</div></div>
            </div>
            <div className="space-y-2">
              {DAYS.map(({ k, label }) => {
                const w = current.withdrawals[k];
                return (
                  <div key={k} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <div className="font-medium">{label}</div>
                      <div className="text-xs text-muted-foreground">+{fmt(Number(w.amount))}</div>
                    </div>
                    <button onClick={() => toggleDay(k)} className={`px-3 py-1.5 rounded-lg text-sm ${w.taken ? "bg-[var(--success)] text-white" : "bg-muted text-foreground"}`}>
                      {w.taken ? "Taken" : "Available"}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Net this cycle</span>
              <span className="font-display font-bold text-lg">{fmt(taken - Number(current.repayment_amount))}</span>
            </div>
          </Card>

          {monWarning && (
            <div className="glass glow-warning rounded-xl p-4 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div className="text-sm">Taking Monday's $53.99 still won't prevent a negative balance after repayment.</div>
            </div>
          )}
        </>
      ) : (
        <Card><div className="text-sm text-muted-foreground">No active cycle. Start one to track this week's Earn In.</div></Card>
      )}

      <Card>
        <h3 className="font-display font-semibold mb-3">History</h3>
        {cycles.slice(1).length === 0 && <div className="text-sm text-muted-foreground">No past cycles yet.</div>}
        {cycles.slice(1).map((c: any) => (
          <div key={c.id} className="flex justify-between py-2 border-b border-border last:border-0 text-sm">
            <span>{fmtShortDate(c.week_start)} → {fmtShortDate(c.repayment_date)}</span>
            <span className="text-muted-foreground">-{fmt(Number(c.repayment_amount))}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
