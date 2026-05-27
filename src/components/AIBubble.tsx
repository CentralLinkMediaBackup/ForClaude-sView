import { useState } from "react";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAccounts, useTransactions, useSubscriptions, usePaychecks, useDebts, useTilt, useEarnin, useAfterpay } from "@/lib/queries";
import { fmt } from "@/lib/format";

type Msg = { role: "user" | "assistant"; content: string };

const suggestions = [
  "Can I eat out tonight?",
  "When's my next bill?",
  "Am I safe this week?",
  "Log a transaction",
];

export function AIBubble() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: accounts = [] } = useAccounts();
  const { data: txs = [] } = useTransactions();
  const { data: subs = [] } = useSubscriptions();
  const { data: pcs = [] } = usePaychecks();
  const { data: debts = [] } = useDebts();
  const { data: tilt = [] } = useTilt();
  const { data: earnin = [] } = useEarnin();
  const { data: afterpay = [] } = useAfterpay();

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const newMsgs: Msg[] = [...msgs, { role: "user", content: text }];
    setMsgs(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const context = {
        balance: accounts.reduce((s, a: any) => s + Number(a.balance || 0), 0),
        accounts: accounts.map((a: any) => ({ name: a.name, balance: Number(a.balance) })),
        recent_transactions: txs.slice(0, 20),
        upcoming_paychecks: pcs.filter((p: any) => new Date(p.date) >= new Date()).slice(0, 5),
        subscriptions: subs.map((s: any) => ({ name: s.name, amount: Number(s.amount), due_day: s.due_day })),
        debts: debts.map((d: any) => ({ name: d.name, balance: Number(d.current_balance), min: Number(d.min_payment) })),
        active_tilt: tilt.filter((t: any) => t.status === "active"),
        current_earnin: earnin[0],
        active_afterpay: afterpay.filter((a: any) => a.status === "active"),
      };
      const { data, error } = await supabase.functions.invoke("ai-assistant", {
        body: { messages: newMsgs, context },
      });
      if (error) throw error;
      setMsgs([...newMsgs, { role: "assistant", content: data?.reply || "Sorry, I had trouble responding." }]);
    } catch (e: any) {
      setMsgs([...newMsgs, { role: "assistant", content: `Error: ${e.message || "Could not reach AI."}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 h-14 w-14 rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--gold-deep)] text-[oklch(0.18_0.04_265)] shadow-xl hover:scale-105 transition flex items-center justify-center"
        aria-label="Open AI assistant"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[min(380px,calc(100vw-3rem))] h-[min(560px,calc(100vh-8rem))] rounded-2xl glass shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[var(--gold)]" />
              <div className="font-display font-semibold">Financial Assistant</div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 hover:bg-accent/20 rounded"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {msgs.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Ask me anything about your finances.</p>
                <div className="text-xs text-muted-foreground">Current balance: <span className="text-[var(--gold)] font-semibold">{fmt(accounts.reduce((s, a: any) => s + Number(a.balance || 0), 0))}</span></div>
                <div className="grid gap-2">
                  {suggestions.map((s) => (
                    <button key={s} onClick={() => send(s)} className="text-left text-xs px-3 py-2 rounded-lg border border-border hover:bg-accent/10">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`text-sm ${m.role === "user" ? "text-right" : ""}`}>
                {m.role === "user" ? (
                  <div className="inline-block px-3 py-2 rounded-2xl bg-[var(--gold)] text-[oklch(0.18_0.04_265)] max-w-[80%]">{m.content}</div>
                ) : (
                  <div className="whitespace-pre-wrap text-foreground">{m.content}</div>
                )}
              </div>
            ))}
            {loading && <div className="text-sm text-muted-foreground">Thinking…</div>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-3 border-t border-border flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="flex-1 px-3 py-2 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
            />
            <button type="submit" disabled={loading} className="px-3 rounded-lg bg-[var(--gold)] text-[oklch(0.18_0.04_265)] disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
    </>
  );
}
