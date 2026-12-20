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
