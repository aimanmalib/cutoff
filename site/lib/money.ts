import { config } from "@/lib/config";

const NBSP = " ";

/** "RM 1,204.50". Hand-rolled so server and browser print the same characters (no hydration drift from Intl). */
export function formatMoney(value: number): string {
  const [whole, cents] = value.toFixed(2).split(".");
  return `${config.currencySymbol}${NBSP}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

/** "14:02:00" plus elapsed seconds, as a wall-clock string. */
export function clockAfter(startsAt: string, elapsedSeconds: number): string {
  const [h, m, s] = startsAt.split(":").map(Number);
  const total = h * 3600 + m * 60 + s + Math.round(elapsedSeconds);
  const part = (n: number) => String(n).padStart(2, "0");
  return `${part(Math.floor(total / 3600) % 24)}:${part(Math.floor(total / 60) % 60)}:${part(total % 60)}`;
}
