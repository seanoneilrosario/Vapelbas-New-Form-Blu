import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Loader2,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { ProductSelector } from "./ProductSelector";
import { OrderSummary } from "./OrderSummary";
import type { PublicOrderForm } from "@/lib/api/types";
import { customerSchema, type CustomerDetails } from "@/lib/validation/customer";
import { formatCurrency, round2, todayISO } from "@/lib/config";
import { submitOrder } from "@/lib/order.functions";
import { cn } from "@/lib/utils";

type Product = PublicOrderForm["products"][number];
type Line = { uid: string; product: Product | null; quantity: number };
type Phase = "details" | "review" | "processing" | "result";
type ResultState = { status: string; orderReference: string | null };

const EMPTY_CUSTOMER: CustomerDetails = {
  pharmacistFullName: "",
  pharmacyName: "",
  aphraNumber: "",
  abn: "",
  shippingAddress: {
    address1: "",
    city: "",
    province: "",
    zip: "",
    country: "Australia",
  },
  email: "",
};

function newUid() {
  return Math.random().toString(36).slice(2, 10);
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function OrderFormSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function OrderFormView({ form }: { form: PublicOrderForm }) {
  const orderDate = useMemo(() => {
    const date = new Date();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }, []);
  const [customer, setCustomer] = useState<CustomerDetails>(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lines, setLines] = useState<Line[]>([{ uid: "line-1", product: null, quantity: 1 }]);
  const [phase, setPhase] = useState<
    "details" | "form" | "review" | "processing" | "result"
  >("form");
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);

const submit = useServerFn(submitOrder);

  const toggleProduct = (
    product: (typeof form.products)[number],
  ) => {
    setLines((currentLines) => {
      const existing = currentLines.find(
        (line) =>
          line.product?.productId === product.productId &&
          line.product?.variantId === product.variantId,
      );

      // Product is already selected → remove it
      if (existing) {
        return currentLines.filter(
          (line) => line.uid !== existing.uid,
        );
      }

      // Product isn't selected → add it
      return [
        ...currentLines,
        {
          uid: crypto.randomUUID(),
          product,
          quantity: 1,
        },
      ];
    });
  };

  const updateProductQuantity = (
    product: (typeof form.products)[number],
    quantity: number,
  ) => {
    setLines((currentLines) =>
      currentLines.map((line) =>
        line.product?.productId === product.productId &&
        line.product?.variantId === product.variantId
          ? {
              ...line,
              quantity: Math.max(1, quantity),
            }
          : line,
      ),
    );
  };

  const summaryLines = lines
    .filter((l): l is Line & { product: Product } => l.product !== null)
    .map((l) => ({
      productId: l.product.productId,
      name: l.product.name,
      quantity: l.quantity,
      unitPrice: l.product.price,
      subtotal: round2(l.product.price * l.quantity),
    }));
  const subtotal = round2(summaryLines.reduce((s, l) => s + l.subtotal, 0));

  const gst = round2(subtotal * 0.1);
  const total = round2(subtotal + gst);

  const selectedIds = lines.filter((l) => l.product).map((l) => l.product!.productId);

  function setField(key: keyof CustomerDetails, value: string) {
    setCustomer((c) => ({ ...c, [key]: value }));
    setErrors((e) => {
      const next = { ...e };
      delete next[key];
      return next;
    });
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    const parsed = customerSchema.safeParse(customer);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
    }
    if (summaryLines.length === 0) next["items"] = "Add at least one product to your order.";
    lines.forEach((l) => {
      if (l.product && (!Number.isInteger(l.quantity) || l.quantity < 1)) {
        next[`qty-${l.uid}`] = "Quantity must be a whole number of 1 or more.";
      }
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildSubmission(idempotencyKey: string) {
    return {
      slug: form.slug,
      customer: customerSchema.parse(customer),
      items: summaryLines.map((l) => {
        const product = form.products.find(
          (p) => p.productId === l.productId,
        )!;

        return {
          productId: product.productId,
          ...(product.variantId
            ? { variantId: product.variantId }
            : {}),
          quantity: l.quantity,
        };
      }),
      idempotencyKey,
    };
  }

  async function handlePlaceOrder() {
    if (phase === "processing") return;

    setFormError(null);
    setPhase("processing");
    setBusyMessage("Submitting your order…");

    const idempotencyKey = `${form.slug}-${Date.now().toString(36)}-${newUid()}`;
    const submission = buildSubmission(idempotencyKey);

    try {
      const confirmation = await submit({
        data: submission,
      });

      setResult(confirmation);
      setPhase("result");
    } catch (err) {
      console.error(err);

      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );

      setPhase("review");
    } finally {
      setBusyMessage(null);
    }
  }

  /* ------------------------------ result view ----------------------------- */
  if (phase === "result" && result) {
    const success = result.status === "successful";

    return (
      <div className="panel mx-auto max-w-xl p-8 text-center">
        {success ? (
          <CheckCircle2 className="mx-auto size-12 text-success" />
        ) : (
          <XCircle className="mx-auto size-12 text-destructive" />
        )}

        <h2 className="mt-4 text-2xl">
          {success ? "Order submitted successfully" : "Order could not be submitted"}
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          {success
            ? "Your order has been received and will be processed by our team."
            : "We were unable to submit your order. Please try again."}
        </p>

        {success && result.orderReference ? (
          <p className="mt-4 rounded-lg bg-secondary px-4 py-3 text-sm">
            Order reference{" "}
            <span className="font-semibold tracking-wide">
              {result.orderReference}
            </span>
          </p>
        ) : null}

        <div className="mt-6 flex justify-center">
          <Button
            variant="outline"
            onClick={() => {
              setPhase("form");
              setResult(null);
              setFormError(null);
              setBusyMessage(null);
              setLines([]);
            }}
          >
            Back to order form
          </Button>
        </div>
      </div>
    );
  }

  /* ------------------------------ review view ----------------------------- */
  if (phase === "review" || phase === "processing") {
    const busy = phase === "processing";

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <button
          type="button"
          onClick={() => !busy && setPhase("details")}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
          disabled={busy}
        >
          <ArrowLeft className="size-4" />
          Back to order details
        </button>

        <div className="panel p-6 sm:p-8">
          <h2 className="text-xl">Review your order</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            {form.name} · {orderDate}
          </p>

          <Separator className="my-5" />

          <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Pharmacist</dt>
              <dd className="font-medium">
                {customer.pharmacistFullName}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">Pharmacy</dt>
              <dd className="font-medium">
                {customer.pharmacyName}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">AHPRA No.</dt>
              <dd className="font-medium">
                {customer.aphraNumber}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">ABN</dt>
              <dd className="font-medium">
                {customer.abn}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">
                Delivery address
              </dt>
              <dd className="font-medium">
                <div>{customer.shippingAddress.address1}</div>
                <div>
                  {customer.shippingAddress.city},{" "}
                  {customer.shippingAddress.province}{" "}
                  {customer.shippingAddress.zip}
                </div>
                <div>{customer.shippingAddress.country}</div>
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium">
                {customer.email}
              </dd>
            </div>
          </dl>

          <Separator className="my-5" />

          <OrderSummary
            lines={summaryLines}
            currency={form.currency}
            subtotal={subtotal}
            gst={gst}
            total={total}
          />

          {formError ? (
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {formError}
            </p>
          ) : null}

          <Button
            className="mt-6 h-12 w-full text-base"
            onClick={handlePlaceOrder}
            disabled={busy || summaryLines.length === 0}
          >
            {busy ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                {busyMessage ?? "Submitting order…"}
              </>
            ) : (
              <>
                Place Order ·{" "}
                {formatCurrency(total, form.currency)}
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  /* ------------------------------ details view ---------------------------- */
  return (
    <form
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        if (validate()) {
          setFormError(null);
          setPhase("review");
        }
      }}
      noValidate
    >
      <div className="space-y-6">
        {/* Customer details */}
        <section className="panel p-6 sm:p-8">
          <h2 className="text-xl">Order details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tell us who this order is for and where it should be delivered.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="orderDate" label="Date of order" hint="Set automatically — cannot be changed">
              <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground">
                <CalendarDays className="size-4" />
                <span>{orderDate}</span>
              </div>
              <input type="hidden" name="orderDate" value={orderDate} readOnly />
            </Field>

            <Field id="pharmacistFullName" label="Pharmacist full name" error={errors["pharmacistFullName"]}>
              <Input
                id="pharmacistFullName"
                value={customer.pharmacistFullName}
                onChange={(e) => setField("pharmacistFullName", e.target.value)}
                placeholder="Jane Smith"
                autoComplete="name"
                maxLength={120}
              />
            </Field>

            <Field id="pharmacyName" label="Pharmacy name" error={errors["pharmacyName"]}>
              <Input
                id="pharmacyName"
                value={customer.pharmacyName}
                onChange={(e) => setField("pharmacyName", e.target.value)}
                placeholder="Example Pharmacy"
                maxLength={120}
              />
            </Field>

            <Field id="aphraNumber" label="AHPRA number" error={errors["aphraNumber"]}>
              <Input
                id="aphraNumber"
                value={customer.aphraNumber}
                onChange={(e) => setField("aphraNumber", e.target.value)}
                placeholder="PHA0001234567"
                maxLength={32}
              />
            </Field>

            <Field id="abn" label="ABN" error={errors["abn"]} hint="11 digits">
              <Input
                id="abn"
                value={customer.abn}
                onChange={(e) => setField("abn", e.target.value)}
                placeholder="12 345 678 901"
                inputMode="numeric"
                maxLength={20}
              />
            </Field>

            <Field id="email" label="Email address" error={errors["email"]}>
              <Input
                id="email"
                type="email"
                value={customer.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="orders@examplepharmacy.com.au"
                autoComplete="email"
                maxLength={255}
              />
            </Field>

            <div className="sm:col-span-2">
              <div className="grid gap-4">
                <Field
                  id="shippingAddress.address1"
                  label="Street address"
                  error={errors["shippingAddress.address1"]}
                >
                  <Input
                    id="shippingAddress.address1"
                    value={customer.shippingAddress.address1}
                    onChange={(e) =>
                      setCustomer((current) => ({
                        ...current,
                        shippingAddress: {
                          ...current.shippingAddress,
                          address1: e.target.value,
                        },
                      }))
                    }
                    placeholder="14 Milsom Street"
                    maxLength={250}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="shippingAddress.city"
                    label="City / Suburb"
                    error={errors["shippingAddress.city"]}
                  >
                    <Input
                      id="shippingAddress.city"
                      value={customer.shippingAddress.city}
                      onChange={(e) =>
                        setCustomer((current) => ({
                          ...current,
                          shippingAddress: {
                            ...current.shippingAddress,
                            city: e.target.value,
                          },
                        }))
                      }
                      placeholder="Perth"
                      maxLength={100}
                    />
                  </Field>

                  <Field
                    id="shippingAddress.province"
                    label="State"
                    error={errors["shippingAddress.province"]}
                  >
                    <select
                      id="shippingAddress.province"
                      value={customer.shippingAddress.province}
                      onChange={(e) =>
                        setCustomer((current) => ({
                          ...current,
                          shippingAddress: {
                            ...current.shippingAddress,
                            province: e.target.value,
                          },
                        }))
                      }
                      className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/20"
                    >
                      <option value="">Select state</option>
                      <option value="ACT">ACT</option>
                      <option value="NSW">NSW</option>
                      <option value="NT">NT</option>
                      <option value="QLD">QLD</option>
                      <option value="SA">SA</option>
                      <option value="TAS">TAS</option>
                      <option value="VIC">VIC</option>
                      <option value="WA">WA</option>
                    </select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="shippingAddress.zip"
                    label="Postcode"
                    error={errors["shippingAddress.zip"]}
                  >
                    <Input
                      id="shippingAddress.zip"
                      value={customer.shippingAddress.zip}
                      onChange={(e) =>
                        setCustomer((current) => ({
                          ...current,
                          shippingAddress: {
                            ...current.shippingAddress,
                            zip: e.target.value,
                          },
                        }))
                      }
                      placeholder="6000"
                      inputMode="numeric"
                      maxLength={10}
                    />
                  </Field>

                  <Field
                    id="shippingAddress.country"
                    label="Country"
                    error={errors["shippingAddress.country"]}
                  >
                    <select
                      id="shippingAddress.country"
                      value={customer.shippingAddress.country}
                      onChange={(e) =>
                        setCustomer((current) => ({
                          ...current,
                          shippingAddress: {
                            ...current.shippingAddress,
                            country: e.target.value,
                          },
                        }))
                      }
                      className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/20"
                    >
                      <option value="Australia">Australia</option>
                    </select>
                  </Field>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Products */}
        <section className="panel p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl">Products</h2>
            <span className="text-xs text-muted-foreground">
              Pricing shown is set for Vapelabs
            </span>
          </div>

          <div className="mb-6 rounded-lg border bg-muted/30 p-4 mt-4">
            <h3 className="text-sm font-semibold">
              Product Schedule Information
            </h3>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border bg-background p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-secondary px-2 py-0.5 text-xs font-semibold">
                    S3
                  </span>
                  <span className="text-sm font-medium">
                    Pharmacist Only Medicine
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Medicines classified as Schedule 3 can be supplied by a pharmacist
                  without a prescription, subject to applicable requirements.
                </p>
              </div>

              <div className="rounded-md border bg-background p-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-secondary px-2 py-0.5 text-xs font-semibold">
                    S4
                  </span>
                  <span className="text-sm font-medium">
                    Prescription Only Medicine
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Medicines classified as Schedule 4 are prescription-only medicines
                  and require an appropriate prescription for supply.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">
                Products
              </Label>

              <p className="mt-1 text-sm text-muted-foreground">
                Select the products you want to order and specify the quantity for each.
              </p>
            </div>

            <ProductSelector
              products={form.products}
              selectedProducts={lines
                .filter((line) => line.product)
                .map((line) => ({
                  product: line.product!,
                  quantity: line.quantity,
                }))}
              currency={form.currency}
              onToggle={toggleProduct}
              onQuantityChange={updateProductQuantity}
            />
          </div>

        </section>
      </div>

      {/* Sticky summary */}
      <aside className="panel p-6 lg:sticky lg:top-6">
        <h2 className="text-lg">Order summary</h2>
        <div className="mt-4">
          <OrderSummary
            lines={summaryLines}
            currency={form.currency}
            subtotal={subtotal}
            gst={gst}
            total={total}
          />
        </div>
        <Button type="submit" className="mt-6 h-11 w-full">
          Review order
        </Button>
      </aside>
    </form>
  );
}
