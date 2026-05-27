import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageTitle, GoldButton } from "@/components/ui-kit";
import { useAccounts, useProfile, useMutate } from "@/lib/queries";
import { useTheme } from "@/components/ThemeProvider";
import { fmt } from "@/lib/format";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/settings")({ component: () => <AppLayout><Settings /></AppLayout> });

function Settings() {
  const { data: accounts = [] } = useAccounts();
  const { data: profile } = useProfile();
  const accountsM = useMutate("accounts");
  const profilesM = useMutate("profiles");
  const { theme, setTheme } = useTheme();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const total = accounts.reduce((s, a: any) => s + Number(a.balance || 0), 0);

  const saveBalance = async (id: string) => {
    const v = parseFloat(edits[id] || "0");
    if (isNaN(v)) return;
    await accountsM.update.mutateAsync({ id, balance: v });
    setEdits((p) => { const n = { ...p }; delete n[id]; return n; });
    toast.success("Balance updated");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageTitle title="Settings" subtitle="Account balances and preferences" />

      <Card>
        <h3 className="font-display font-semibold mb-4">Account Balances</h3>
        <div className="space-y-3">
          {accounts.map((a: any) => (
            <div key={a.id} className="flex items-center gap-3">
              <div className="flex-1 font-medium">{a.name}</div>
              <input
                type="number" step="0.01"
                defaultValue={Number(a.balance).toFixed(2)}
                onChange={(e) => setEdits((p) => ({ ...p, [a.id]: e.target.value }))}
                className="w-32 px-3 py-2 rounded-lg bg-background border border-border text-right"
              />
              <GoldButton onClick={() => saveBalance(a.id)}>Save</GoldButton>
            </div>
          ))}
          <div className="flex items-center justify-between pt-3 border-t border-border">
            <div className="font-display font-semibold">Total</div>
            <div className="font-display text-2xl font-bold text-[var(--gold)]">{fmt(total)}</div>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-display font-semibold mb-4">Profile</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Name</label>
            <input defaultValue={profile?.name || ""} onBlur={(e) => profile && profilesM.update.mutate({ id: profile.id, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Title</label>
            <input defaultValue={profile?.title || ""} onBlur={(e) => profile && profilesM.update.mutate({ id: profile.id, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border" />
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-display font-semibold mb-4">Theme</h3>
        <div className="flex gap-2">
          <button onClick={() => setTheme("dark")} className={`px-4 py-2 rounded-lg border ${theme === "dark" ? "bg-[var(--gold)] text-[oklch(0.18_0.04_265)] border-[var(--gold)]" : "border-border"}`}>Dark</button>
          <button onClick={() => setTheme("light")} className={`px-4 py-2 rounded-lg border ${theme === "light" ? "bg-[var(--gold)] text-[oklch(0.18_0.04_265)] border-[var(--gold)]" : "border-border"}`}>Light</button>
        </div>
      </Card>

      <Card>
        <h3 className="font-display font-semibold mb-2">Reference Settings</h3>
        <div className="text-sm text-muted-foreground space-y-1">
          <div>TILT max: $400.00 · Instant fee: $12.00</div>
          <div>Earn In cycle: Fri $155.99 · Sat $155.99 · Sun $105.99 · Mon $53.99 · Repayment $521.96</div>
          <div>Paycheck: $980.00 weekly on Fridays</div>
        </div>
      </Card>
    </div>
  );
}
