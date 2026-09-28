import { formatCurrency } from "@/lib/config";
import { Separator } from "@/components/ui/separator";

export type SummaryLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export function OrderSummary({
  lines,
  currency,
  subtotal,
  gst,
  total,
}: {
  lines: SummaryLine[];
  currency: string;
  subtotal: number;
  gst: number;
  total: number;
}) {
  return (
    <div className="space-y-4">
      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No products selected yet. Your totals will appear here.
        </p>
      ) : (
        <ul className="space-y-3">
          {lines.map((line) => (
            <li
              key={line.productId}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <span className="min-w-0">
                <span className="block font-medium leading-snug">
                  {line.name}
                </span>

                <span className="text-xs text-muted-foreground">
                  Qty {line.quantity} ×{" "}
                  {formatCurrency(line.unitPrice, currency)}
                </span>
              </span>

              <span className="shrink-0 font-semibold tabular-nums">
                {formatCurrency(line.subtotal, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Separator />

      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal (ex GST)</span>
          <span className="tabular-nums">
            {formatCurrency(subtotal, currency)}
          </span>
        </div>

        <div className="flex justify-between text-muted-foreground">
          <span>GST (10%)</span>
          <span className="tabular-nums">
            {formatCurrency(gst, currency)}
          </span>
        </div>

        <div className="flex justify-between text-base font-semibold">
          <span>Total (inc GST)</span>
          <span className="tabular-nums">
            {formatCurrency(total, currency)}
          </span>
        </div>

        <p className="pt-1 text-xs text-muted-foreground">
          All prices in {currency}. GST is calculated at 10%.
        </p>
      </div>
    </div>
  );
}