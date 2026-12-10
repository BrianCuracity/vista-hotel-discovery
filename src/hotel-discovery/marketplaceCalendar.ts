/** Calendar policy, evaluated in New York, independent of the browser's timezone. */
export const marketplaceToday = (now = new Date()) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
}).format(now);
export function releaseDate(month: string) {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - 2);
  return date.toISOString().slice(0, 10);
}
export function claimDeadline(month: string) {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(-14);
  return date.toISOString().slice(0, 10);
}
export function calendarPhase(month: string, cutoff: string, now = new Date()) {
  const today = marketplaceToday(now);
  return today < releaseDate(month) ? "Future" : today > cutoff ? "Closed" : "Open";
}
export function nextMarketplaceBoundary(now = new Date()) {
  const date = new Date(`${marketplaceToday(now)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  const nextDay = date.toISOString().slice(0, 10);
  const hour = new Intl.DateTimeFormat("en", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" });
  for (const offset of ["-04:00", "-05:00"]) {
    const candidate = new Date(`${nextDay}T00:00:00${offset}`);
    if (marketplaceToday(candidate) === nextDay && hour.format(candidate) === "00") return candidate;
  }
  throw new Error("The next marketplace calendar boundary could not be determined.");
}
