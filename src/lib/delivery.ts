import { pinSchema } from "@/schemas/catalog";
export function deliveryWindow(pin: string, min: number, max: number) {
  const postal = pinSchema.parse(pin);
  // Demo routing until carrier serviceability is connected.
  const extra = /^(110|400|560|600|700|500)/.test(postal)
    ? 0
    : /^(17|19|79|744)/.test(postal)
      ? 2
      : 1;
  return [min + extra, max + extra];
}
export function deliveryDate(min: number, max: number, now: Date) {
  const date = new Date(now.getTime() + 19800000);
  const fmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
  function add(days: number) {
    const d = new Date(date);
    while (days > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (![0, 6].includes(d.getUTCDay())) days--;
    }
    return fmt.format(d);
  }
  return min === max ? add(min) : add(min) + " – " + add(max);
}
