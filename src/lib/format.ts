export const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);

export const fmtDate = (d: string | Date) => {
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

export const fmtShortDate = (d: string | Date) => {
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export function nextDueDate(dueDay: number | null, frequency = "monthly"): Date {
  const now = new Date();
  if (!dueDay) return now;
  let d = new Date(now.getFullYear(), now.getMonth(), dueDay);
  if (d < now) d = new Date(now.getFullYear(), now.getMonth() + 1, dueDay);
  return d;
}

export function nextFriday(from = new Date()): Date {
  const d = new Date(from);
  const day = d.getDay();
  const diff = (5 - day + 7) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d;
}
