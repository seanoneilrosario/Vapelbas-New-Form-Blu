import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/config";
import type { PublicOrderForm } from "@/lib/api/types";

type Product = PublicOrderForm["products"][number];

export function ProductSelector({
  products,
  value,
  currency,
  disabledIds,
  onSelect,
}: {
  products: Product[];
  value: Product | null;
  currency: string;
  disabledIds: string[];
  onSelect: (product: Product) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-auto min-h-11 w-full justify-between py-2 font-normal"
        >
          {value ? (
            <span className="flex min-w-0 items-center gap-3 text-left">
              {value.imageUrl ? (
                <img
                  src={value.imageUrl}
                  alt=""
                  className="size-9 shrink-0 rounded border object-contain"
                />
              ) : (
                <span className="size-9 shrink-0 rounded border bg-muted" />
              )}

              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {value.name}
                </span>

                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {value.nicotineStrength && (
                    <span>{value.nicotineStrength}</span>
                  )}

                  {value.schedule && (
                    <>
                      <span>•</span>
                      <span>{value.schedule}</span>
                    </>
                  )}
                </span>
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">
              Search and select a product
            </span>
          )}

          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(30rem,calc(100vw-2rem))] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search products…" className="h-11" />
          <CommandList>
            <CommandEmpty>No products match that search.</CommandEmpty>
            <CommandGroup>
              {products.map((product) => {
                const alreadyUsed =
                  disabledIds.includes(product.productId) && value?.productId !== product.productId;
                return (
                  <CommandItem
                    key={`${product.productId}-${product.variantId ?? ""}`}
                    value={`${product.name} ${product.description ?? ""} ${
                      product.nicotineStrength ?? ""
                    } ${product.schedule ?? ""} ${product.barcode ?? ""}`}
                    disabled={alreadyUsed}
                    onSelect={() => {
                      onSelect(product);
                      setOpen(false);
                    }}
                    className="items-start gap-3 py-3"
                  >
                    {/* Product image */}
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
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

                    {/* Check icon */}
                    <Check
                      className={cn(
                        "mt-1 size-4 shrink-0",
                        value?.productId === product.productId
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />

                    {/* Product information */}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {product.name}
                      </span>

                      {product.description ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {product.description}
                        </span>
                      ) : null}

                      {/* Nicotine + schedule */}
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        {product.nicotineStrength ? (
                          <span className="rounded bg-secondary px-1.5 py-0.5">
                            {product.nicotineStrength}
                          </span>
                        ) : null}

                        {product.schedule ? (
                          <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">
                            {product.schedule}
                          </span>
                        ) : null}
                      </span>

                      {/* RRP */}
                      {product.rrpIncGst != null ? (
                        <span className="mt-1 block text-xs text-muted-foreground">
                          RRP {formatCurrency(product.rrpIncGst, currency)}
                        </span>
                      ) : null}

                      {alreadyUsed ? (
                        <span className="mt-1 block text-xs text-warning">
                          Already in this order
                        </span>
                      ) : null}
                    </span>

                    {/* Wholesale price */}
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {formatCurrency(product.price, currency)}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
