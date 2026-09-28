import { Check, Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/config";
import type { PublicOrderForm } from "@/lib/api/types";

type Product = PublicOrderForm["products"][number];

export type SelectedProduct = {
  product: Product;
  quantity: number;
};

export function ProductSelector({
  products,
  selectedProducts,
  currency,
  onToggle,
  onQuantityChange,
}: {
  products: Product[];
  selectedProducts: SelectedProduct[];
  currency: string;
  onToggle: (product: Product) => void;
  onQuantityChange: (product: Product, quantity: number) => void;
}) {
  const getSelectedProduct = (product: Product) => {
    return selectedProducts.find(
      (item) =>
        item.product.productId === product.productId &&
        item.product.variantId === product.variantId,
    );
  };

  return (
    <div className="space-y-3">
      {products.map((product) => {
        const selected = getSelectedProduct(product);
        const quantity = selected?.quantity ?? 1;

        const lineTotal = product.price * quantity;

        const consumerUnits =
          product.consumerUnitsPerUom * quantity;

        return (
          <div
            key={`${product.productId}-${product.variantId ?? ""}`}
            className={cn(
              "rounded-lg border p-4 transition-colors",
              selected
                ? "border-primary bg-primary/5"
                : "bg-card hover:bg-muted/30",
            )}
          >
            <div className="flex items-start gap-3">
              {/* Checkbox */}
              <button
                type="button"
                onClick={() => onToggle(product)}
                aria-label={
                  selected
                    ? `Remove ${product.name}`
                    : `Add ${product.name}`
                }
                className={cn(
                  "mt-1 flex size-5 shrink-0 items-center justify-center rounded border transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background",
                )}
              >
                {selected && <Check className="size-3.5" />}
              </button>

              {/* Product image */}
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="size-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    No image
                  </span>
                )}
              </div>

              {/* Product information */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-medium leading-tight">
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      {formatCurrency(product.price, currency)}
                    </div>

                    <div className="text-xs text-muted-foreground">
                      per inner
                    </div>
                  </div>
                </div>

                {/* Product details */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {product.nicotineStrength && (
                    <span className="rounded bg-secondary px-2 py-0.5 text-xs">
                      {product.nicotineStrength}
                    </span>
                  )}

                  {product.schedule && (
                    <span className="rounded bg-secondary px-2 py-0.5 text-xs font-medium">
                      {product.schedule}
                    </span>
                  )}

                  <span className="text-xs text-muted-foreground">
                    {product.consumerUnitsPerUom} consumer units / inner
                  </span>
                </div>

                {/* Quantity */}
                {selected && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        Quantity
                      </span>

                      <div className="flex items-center rounded-md border bg-background">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9"
                          disabled={quantity <= 1}
                          onClick={() =>
                            onQuantityChange(
                              product,
                              quantity - 1,
                            )
                          }
                        >
                          <Minus className="size-3.5" />
                        </Button>

                        <span className="w-10 text-center text-sm font-medium tabular-nums">
                          {quantity}
                        </span>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-9"
                          onClick={() =>
                            onQuantityChange(
                              product,
                              quantity + 1,
                            )
                          }
                        >
                          <Plus className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="text-xs text-muted-foreground">
                      {consumerUnits} consumer units
                    </div>

                    <div className="ml-auto text-sm font-semibold tabular-nums">
                      {formatCurrency(lineTotal, currency)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}