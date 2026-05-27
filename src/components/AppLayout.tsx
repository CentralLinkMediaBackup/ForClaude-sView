import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard, CalendarDays, Receipt, CreditCard, TrendingUp,
  DollarSign, ShoppingBag, PiggyBank, Wallet, Repeat, Settings, Moon, Sun
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { AIBubble } from "./AIBubble";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/expenses", label: "Expenses Tracker", icon: Receipt },
  { to: "/debts", label: "Debts", icon: CreditCard },
  { to: "/tilt", label: "TILT", icon: TrendingUp },
  { to: "/earnin", label: "Earn In", icon: DollarSign },
  { to: "/afterpay", label: "Afterpay", icon: ShoppingBag },
  { to: "/savings", label: "Savings", icon: PiggyBank },
  { to: "/paychecks", label: "Paychecks", icon: Wallet },
  { to: "/subscriptions", label: "Monthly Subscriptions", icon: Repeat },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const loc = useLocation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="p-5 border-b border-sidebar-border">
          <div className="font-display font-bold text-lg leading-tight">
            <span className="text-[var(--gold)]">Edwin Bernal's</span>
          </div>
          <div className="font-display text-sm text-sidebar-foreground/70">Financial Hub</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = loc.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "bg-sidebar-accent text-[var(--gold)] shadow-[inset_2px_0_0_var(--gold)]"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <div className="px-3 py-2 text-xs">
            <div className="font-display font-semibold">Zack Bernal</div>
            <div className="text-sidebar-foreground/60">Founder of CLM</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/40 backdrop-blur">
          <div className="md:hidden font-display font-bold text-[var(--gold)]">Financial Hub</div>
          <div className="flex-1" />
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-2 rounded-lg hover:bg-accent/20 text-foreground/70 hover:text-foreground transition"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>
        <main className="flex-1 p-6 fade-in overflow-x-hidden">{children}</main>
        {/* mobile bottom nav */}
        <nav className="md:hidden flex overflow-x-auto bg-sidebar text-sidebar-foreground border-t border-sidebar-border">
          {navItems.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} className={`flex flex-col items-center gap-1 px-3 py-2 text-[10px] min-w-[64px] ${loc.pathname === to ? "text-[var(--gold)]" : "text-sidebar-foreground/70"}`}>
              <Icon className="h-4 w-4" /><span className="truncate w-14 text-center">{label.split(" ")[0]}</span>
            </Link>
          ))}
        </nav>
      </div>

      <AIBubble />
    </div>
  );
}
