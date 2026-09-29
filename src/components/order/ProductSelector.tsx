import { Check, Minus, Plus } from "lucide-react";

import { formatCurrency } from "@/lib/config";
import type { PublicOrderForm } from "@/lib/api/types";

type Product = PublicOrderForm["products"][number];

type SelectedProduct = {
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
  const getSelectedQuantity = (product: Product) => {
    const selected = selectedProducts.find(
      (item) =>
        item.product.productId === product.productId &&
        item.product.variantId === product.variantId,
    );

    return selected?.quantity ?? 0;
  };

  return (
    <div className="space-y-3">
      {products.map((product) => {
        const quantity = getSelectedQuantity(product);
        const selected = quantity > 0;

        const consumerUnitsPerUom =
          product.consumerUnitsPerUom ?? 1;

        const consumerUnitQuantity =
          quantity * consumerUnitsPerUom;

        const lineTotal = quantity * product.price;

        return (
          <div
            key={`${product.productId}-${product.variantId ?? "default"}`}
            className={[
              "rounded-xl border bg-card p-3 transition-colors sm:p-4",
              selected
                ? "border-primary ring-1 ring-primary/20"
                : "border-border",
            ].join(" ")}
          >
            {/* ===================================================== */}
            {/* DESKTOP */}
            {/* ===================================================== */}
            <div className="hidden items-start gap-3 sm:flex">
              {/* Checkbox */}
              <button
                type="button"
                onClick={() => onToggle(product)}
                aria-pressed={selected}
                aria-label={
                  selected
                    ? `Remove ${product.name}`
                    : `Select ${product.name}`
                }
                className={[
                  "mt-1 flex size-6 shrink-0 items-center justify-center rounded-md border transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background hover:bg-secondary",
                ].join(" ")}
              >
                {selected ? (
                  <Check className="size-4" />
                ) : null}
              </button>

              {/* Image */}
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary">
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
                <h3 className="text-[15px] font-semibold leading-tight">
                  {product.name}
                </h3>

                {product.description ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {product.description}
                  </p>
                ) : null}

                {/* Nicotine / Schedule / Units */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  {product.nicotineStrength ? (
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                      {product.nicotineStrength}
                    </span>
                  ) : null}

                  {product.schedule ? (
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                      {product.schedule}
                    </span>
                  ) : null}

                  <span className="text-muted-foreground">
                    {consumerUnitsPerUom} consumer units / inner
                  </span>
                </div>

                {/* Barcode */}
                {product.barcode ? (
                  <div className="mt-1.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Barcode:
                    </span>{" "}
                    <span className="font-mono">
                      {product.barcode}
                    </span>
                  </div>
                ) : null}

                {/* RRP */}
                {product.rrpIncGst != null ? (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      RRP:
                    </span>{" "}
                    <span className="font-semibold text-foreground">
                      {formatCurrency(
                        product.rrpIncGst,
                        currency,
                      )}
                    </span>{" "}
                    / consumer unit inc. GST
                  </div>
                ) : null}

                {/* Selected quantity summary */}
                {selected ? (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {quantity}{" "}
                    {quantity === 1 ? "inner" : "inners"} ·{" "}
                    {consumerUnitQuantity} consumer units
                  </p>
                ) : null}
              </div>

              {/* Desktop right side */}
              <div className="w-28 shrink-0 text-right">
                <p className="text-base font-semibold tabular-nums">
                  {formatCurrency(product.price, currency)}
                </p>

                <p className="text-[11px] text-muted-foreground">
                  per inner
                </p>

                {selected ? (
                  <>
                    <div className="mt-3 flex justify-end">
                      <div className="flex items-center rounded-md border bg-background">
                        <button
                          type="button"
                          onClick={() =>
                            onQuantityChange(
                              product,
                              Math.max(1, quantity - 1),
                            )
                          }
                          className="flex size-7 items-center justify-center rounded-l-md hover:bg-secondary"
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          <Minus className="size-3.5" />
                        </button>

                        <div className="flex h-7 min-w-8 items-center justify-center border-x px-1 text-xs font-semibold tabular-nums">
                          {quantity}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onQuantityChange(
                              product,
                              quantity + 1,
                            )
                          }
                          className="flex size-7 items-center justify-center rounded-r-md hover:bg-secondary"
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-xs font-semibold tabular-nums">
                      Total{" "}
                      {formatCurrency(lineTotal, currency)}
                    </p>
                  </>
                ) : null}
              </div>
            </div>

            {/* ===================================================== */}
              {/* MOBILE */}
            {/* ===================================================== */}
            <div className="sm:hidden">
              {/* Top row: checkbox left, price right */}
              <div className="flex items-start justify-between">
                {/* Checkbox */}
                <button
                  type="button"
                  onClick={() => onToggle(product)}
                  aria-pressed={selected}
                  aria-label={
                    selected
                      ? `Remove ${product.name}`
                      : `Select ${product.name}`
                  }
                  className={[
                    "flex size-5 shrink-0 items-center justify-center rounded-md border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background hover:bg-secondary",
                  ].join(" ")}
                >
                  {selected ? <Check className="size-3" /> : null}
                </button>

                {/* Price */}
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCurrency(product.price, currency)}
                  </p>

                  <p className="text-[10px] text-muted-foreground">
                    per inner
                  </p>
                </div>
              </div>

              {/* Image */}
              <div className="mt-3 flex size-16 items-center justify-center overflow-hidden rounded-lg border bg-secondary">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="size-full object-contain"
                  />
                ) : (
                  <span className="text-[9px] text-muted-foreground">
                    No image
                  </span>
                )}
              </div>

              {/* Product information */}
              <div className="mt-2">
                <h3 className="text-sm font-semibold leading-tight">
                  {product.name}
                </h3>

                {product.description ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {product.description}
                  </p>
                ) : null}

                {/* Nicotine / Schedule */}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {product.nicotineStrength ? (
                    <span className="rounded-md bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                      {product.nicotineStrength}
                    </span>
                  ) : null}

                  {product.schedule ? (
                    <span className="rounded-md bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                      {product.schedule}
                    </span>
                  ) : null}
                </div>

                {/* Units */}
                <div className="mt-1.5 text-[11px] text-muted-foreground">
                  {consumerUnitsPerUom} consumer units / inner
                </div>

                {/* Barcode */}
                {product.barcode ? (
                  <div className="mt-1.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Barcode:
                    </span>{" "}
                    <span className="font-mono">
                      {product.barcode}
                    </span>
                  </div>
                ) : null}

                {/* RRP */}
                {product.rrpIncGst != null ? (
                  <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                    <span className="font-medium text-foreground">
                      RRP:
                    </span>{" "}
                    <span className="font-semibold text-foreground">
                      {formatCurrency(
                        product.rrpIncGst,
                        currency,
                      )}
                    </span>{" "}
                    / consumer unit inc. GST
                  </div>
                ) : null}

                {/* Selected quantity */}
                {selected ? (
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Quantity
                      </p>

                      <div className="mt-1 flex items-center rounded-md border bg-background">
                        <button
                          type="button"
                          onClick={() =>
                            onQuantityChange(
                              product,
                              Math.max(1, quantity - 1),
                            )
                          }
                          className="flex size-7 items-center justify-center rounded-l-md hover:bg-secondary"
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          <Minus className="size-3" />
                        </button>

                        <div className="flex h-7 min-w-8 items-center justify-center border-x px-1 text-xs font-semibold tabular-nums">
                          {quantity}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onQuantityChange(
                              product,
                              quantity + 1,
                            )
                          }
                          className="flex size-7 items-center justify-center rounded-r-md hover:bg-secondary"
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] text-muted-foreground">
                        {consumerUnitQuantity} consumer units
                      </p>

                      <p className="mt-0.5 text-sm font-semibold tabular-nums">
                        {formatCurrency(lineTotal, currency)}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}