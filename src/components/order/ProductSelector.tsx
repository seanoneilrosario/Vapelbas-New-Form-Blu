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
          className="h-11 w-full justify-between font-normal"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.name : "Search and select a product"}
          </span>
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
                    key={product.productId}
                    value={`${product.name} ${product.description ?? ""}`}
                    disabled={alreadyUsed}
                    onSelect={() => {
                      onSelect(product);
                      setOpen(false);
                    }}
                    className="items-start gap-3 py-2.5"
                  >
                    <Check
                      className={cn(
                        "mt-1 size-4 shrink-0",
                        value?.productId === product.productId ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{product.name}</span>
                      {product.description ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {product.description}
                        </span>
                      ) : null}
                      {alreadyUsed ? (
                        <span className="block text-xs text-warning">Already in this order</span>
                      ) : null}
                    </span>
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
