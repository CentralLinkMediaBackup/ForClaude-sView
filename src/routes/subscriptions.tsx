import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useSubscriptions, useMutate } from "@/lib/queries";
import { fmt } from "@/lib/format";
import { useState } from "react";
import { Trash2, Plus, Check } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/subscriptions")({ component: () => <AppLayout><Subs /></AppLayout> });

function Subs() {
  const { data: subs = [] } = useSubscriptions();
  const m = useMutate("subscriptions");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", amount: "", due_day: "", frequency: "monthly" });

  const total = subs.filter((s: any) => s.active).reduce((sum, s: any) => sum + Number(s.amount || 0), 0);
  const monthKey = new Date().toISOString().slice(0, 7);

  const add = async () => {
    if (!form.name) return;
    await m.insert.mutateAsync({
      name: form.name, amount: parseFloat(form.amount) || 0,
      due_day: form.due_day ? parseInt(form.due_day) : null,
      frequency: form.frequency, active: true,
    });
    setForm({ name: "", amount: "", due_day: "", frequency: "monthly" });
    setShowAdd(false);
    toast.success("Subscription added");
  };

  const togglePaid = (s: any) => {
    m.update.mutate({ id: s.id, paid_this_month: !s.paid_this_month, paid_month: monthKey });
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Monthly Subscriptions" subtitle={`${subs.length} bills · ${fmt(total)} total/month`}
        action={<GoldButton onClick={() => setShowAdd(!showAdd)}><Plus className="inline h-4 w-4 mr-1" />Add</GoldButton>} />

      {showAdd && (
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border sm:col-span-2" />
            <input type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <input type="number" placeholder="Day (1-31)" value={form.due_day} onChange={(e) => setForm({ ...form, due_day: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border" />
            <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} className="px-3 py-2 rounded-lg bg-background border border-border">
              <option value="monthly">Monthly</option>
              <option value="biweekly">Bi-weekly</option>
              <option value="bimonthly">Every 2 months</option>
            </select>
          </div>
          <div className="mt-3"><GoldButton onClick={add}>Add Subscription</GoldButton></div>
        </Card>
      )}

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
              <th className="p-4">Name</th><th className="p-4">Amount</th><th className="p-4">Due</th><th className="p-4">Frequency</th><th className="p-4">Paid</th><th></th>
            </tr>
          </thead>
          <tbody>
            {subs.map((s: any) => {
              const paid = s.paid_this_month && s.paid_month === monthKey;
              return (
                <tr key={s.id} className="border-b border-border last:border-0 hover:bg-accent/5">
                  <td className="p-4 font-medium">{s.name}</td>
                  <td className="p-4">
                    <input type="number" step="0.01" defaultValue={Number(s.amount).toFixed(2)}
                      onBlur={(e) => m.update.mutate({ id: s.id, amount: parseFloat(e.target.value) || 0 })}
                      className="w-24 px-2 py-1 rounded bg-background border border-border" />
                  </td>
                  <td className="p-4">
                    <input type="number" defaultValue={s.due_day || ""} placeholder={s.due_note || "—"}
                      onBlur={(e) => m.update.mutate({ id: s.id, due_day: e.target.value ? parseInt(e.target.value) : null })}
                      className="w-16 px-2 py-1 rounded bg-background border border-border" />
                    {s.due_note && <span className="ml-2 text-xs text-muted-foreground">{s.due_note}</span>}
                  </td>
                  <td className="p-4 text-muted-foreground capitalize">{s.frequency}</td>
                  <td className="p-4">
                    <button onClick={() => togglePaid(s)} className={`h-6 w-6 rounded border flex items-center justify-center ${paid ? "bg-[var(--success)] border-[var(--success)]" : "border-border"}`}>
                      {paid && <Check className="h-3 w-3 text-white" />}
                    </button>
                  </td>
                  <td className="p-4 text-right"><button onClick={() => m.remove.mutate(s.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
