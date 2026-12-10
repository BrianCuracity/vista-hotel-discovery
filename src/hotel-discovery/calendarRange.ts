export function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
export function deliveryMonths(from: string, through: string) {
  const result: { key: string; year: number; index: number; label: string }[] = [];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(from) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(through) || through < from) return result;
  for (let key = from; key <= through && result.length < 240; key = shiftMonth(key, 1)) {
    result.push({ key, year: Number(key.slice(0, 4)), index: Number(key.slice(5)) - 1,
      label: new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-01T12:00:00Z`)) });
  }
  return result;
}
