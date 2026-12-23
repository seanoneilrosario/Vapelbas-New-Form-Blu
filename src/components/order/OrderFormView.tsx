import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { ProductSelector } from "./ProductSelector";
import { OrderSummary } from "./OrderSummary";
import type { PublicOrderForm } from "@/lib/api/types";
import { customerSchema, type CustomerDetails } from "@/lib/validation/customer";
import { formatCurrency, round2 } from "@/lib/config";
import { submitOrder } from "@/lib/order.functions";
import { cn } from "@/lib/utils";
import { AddressAutocomplete } from "../ui/AddressAutocomplete";
import { SignaturePad } from "../ui/SignaturePad";

type Product = PublicOrderForm["products"][number];
type Line = { uid: string; product: Product | null; quantity: number };

const STARTER_BUNDLE_PRICE = 162.52;

type StarterBundleType = "pharmacist-only" | "prescription-only";

const STARTER_BUNDLES = {
  "pharmacist-only": {
    name: "B&M Retail Customer Starter Bundle (S3)",
    schedule: "18.5mg",
    items: [
      { productId: "blu-device", quantity: 6 },
      { productId: "blu-starter-kit-mint-18-5", quantity: 5 },
      { productId: "blu-starter-kit-menthol-18-5", quantity: 5 },
      { productId: "blu-starter-kit-tobacco-18-5", quantity: 5 },
      { productId: "blu-mint-pods-18-5", quantity: 8 },
      { productId: "blu-menthol-pods-18-5", quantity: 5 },
      { productId: "blu-tobacco-pods-18-5", quantity: 5 },
    ],
  },
  "prescription-only": {
    name: "B&M Retail Customer Starter Bundle (S4)",
    schedule: "26.5mg",
    items: [
      { productId: "blu-device", quantity: 6 },
      { productId: "blu-starter-kit-mint-26-5", quantity: 5 },
      { productId: "blu-starter-kit-menthol-26-5", quantity: 5 },
      { productId: "blu-starter-kit-tobacco-18-5", quantity: 5 },
      { productId: "blu-mint-pods-26-5", quantity: 8 },
      { productId: "blu-menthol-pods-26-5", quantity: 5 },
      { productId: "blu-tobacco-pods-18-5", quantity: 5 },
    ],
  },
} as const;

type Phase = "details" | "review" | "processing" | "result";
type ResultState = {
  status: string;
  orderReference: string | null;
  requestPayload: unknown;
  responsePayload: unknown;
};

const EMPTY_CUSTOMER: CustomerDetails = {
  pharmacistFullName: "",
  pharmacyName: "",
  aphraNumber: "",
  abn: "",
  orderedBefore: "",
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
  const [signature, setSignature] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([{ uid: "line-1", product: null, quantity: 1 }]);
  const [phase, setPhase] = useState<
    "details" | "form" | "review" | "processing" | "result"
  >("form");
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [starterBundleType, setStarterBundleType] =
    useState<StarterBundleType | null>(null);

  const isStarterBundle = starterBundleType !== null;



  const submit = useServerFn(submitOrder);

  const toggleProduct = (
    product: (typeof form.products)[number],
  ) => {
    if (isStarterBundle) return;

    setLines((currentLines) => {
      const existing = currentLines.find(
        (line) =>
          line.product?.productId === product.productId &&
          line.product?.variantId === product.variantId,
      );

      if (existing) {
        return currentLines.filter(
          (line) => line.uid !== existing.uid,
        );
      }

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

  const selectedBundle = starterBundleType
    ? STARTER_BUNDLES[starterBundleType]
    : null;

  const starterBundleProducts = selectedBundle
    ? selectedBundle.items.flatMap((bundleItem) => {
        const product = form.products.find(
          (p) => p.productId === bundleItem.productId,
        );

        return product
          ? [{ product, quantity: bundleItem.quantity }]
          : [];
      })
    : [];

  const missingBundleProducts = selectedBundle
    ? selectedBundle.items.filter(
        (bundleItem) =>
          !form.products.some((p) => p.productId === bundleItem.productId),
      )
    : [];

  const individualSummaryLines = lines
  .filter(
    (l): l is Line & { product: Product } =>
      l.product !== null,
  )
  .map((l) => ({
    productId: l.product.productId,
    name: l.product.name,
    quantity: l.quantity,
    unitPrice: l.product.price,
    subtotal: round2(l.product.price * l.quantity),
  }));

  const summaryLines = isStarterBundle
    ? [
        {
          productId: "starter-bundle",
          name: selectedBundle?.name ?? "B&M Retail Customer Starter Bundle",
          quantity: 1,
          unitPrice: STARTER_BUNDLE_PRICE,
          subtotal: STARTER_BUNDLE_PRICE,
        },
      ]
    : individualSummaryLines;

  const subtotal = isStarterBundle
    ? STARTER_BUNDLE_PRICE
    : round2(
        individualSummaryLines.reduce(
          (sum, line) => sum + line.subtotal,
          0,
        ),
      );

  const gst = round2(subtotal * 0.1);
  const total = round2(subtotal + gst);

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
    if (!signature) {
      next["signature"] = "Please provide your signature before continuing.";
    }
    const parsed = customerSchema.safeParse(customer);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!next[key]) next[key] = issue.message;
      }
    }
    if (isStarterBundle) {
      if (!starterBundleType) {
        next["items"] = "Please select a Starter Bundle.";
      } else if (missingBundleProducts.length > 0) {
        next["items"] =
          "Some products in this bundle are not configured yet. Please contact Vapelabs.";
      } else if (starterBundleProducts.length !== 7) {
        next["items"] = "The selected Starter Bundle is not fully configured.";
      }
    } else if (summaryLines.length === 0) {
      next["items"] = "Add at least one product to your order.";
    }
    lines.forEach((l) => {
      if (l.product && (!Number.isInteger(l.quantity) || l.quantity < 1)) {
        next[`qty-${l.uid}`] = "Quantity must be a whole number of 1 or more.";
      }
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildSubmission(idempotencyKey: string) {
    const items = isStarterBundle
      ? starterBundleProducts.map(({ product, quantity }) => ({
          productId: product.productId,
          ...(product.variantId
            ? { variantId: product.variantId }
            : {}),
          quantity:
            quantity * (product.consumerUnitsPerUom ?? 1),
        }))
      : summaryLines.map((line) => {
          const product = form.products.find(
            (p) => p.productId === line.productId,
          )!;

          return {
            productId: product.productId,
            ...(product.variantId
              ? { variantId: product.variantId }
              : {}),
            quantity:
              line.quantity * (product.consumerUnitsPerUom ?? 1),
          };
        });

    return {
      slug: form.slug,
      customer: customerSchema.parse(customer),
      items,
      isStarterBundle,
      ...(starterBundleType ? { starterBundleType } : {}),
      signature,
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

      setResult({
        status: confirmation.status,
        orderReference: confirmation.orderReference,
        requestPayload: submission,
        responsePayload: confirmation,
      });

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

  /* ---------------------------- confirmation view -------------------------- */
  if (phase === "result" && result) {
    const success = result.status === "successful";

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Confirmation header */}
        <section className="panel p-6 sm:p-8">
          <div className="text-center">
            {success ? (
              <CheckCircle2 className="mx-auto size-14 text-success" />
            ) : (
              <XCircle className="mx-auto size-14 text-destructive" />
            )}

            <h2 className="mt-4 text-2xl font-semibold">
              {success
                ? "Order submitted successfully"
                : "Order could not be submitted"}
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              {success
                ? "Your order has been received and will be processed by our team."
                : "We were unable to submit your order. Please try again."}
            </p>

            {success && result.orderReference ? (
              <div className="mx-auto mt-5 max-w-sm rounded-lg bg-secondary px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  Order reference
                </p>

                <p className="mt-1 text-lg font-semibold tracking-wide">
                  {result.orderReference}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        {/* Customer / order details */}
        <section className="panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                Order details
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {form.name} · {orderDate}
              </p>
            </div>
          </div>

          <Separator className="my-5" />

          <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">
                Pharmacist
              </dt>
              <dd className="mt-1 font-medium">
                {customer.pharmacistFullName}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">
                Pharmacy
              </dt>
              <dd className="mt-1 font-medium">
                {customer.pharmacyName}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">
                AHPRA No.
              </dt>
              <dd className="mt-1 font-medium">
                {customer.aphraNumber}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">
                ABN
              </dt>
              <dd className="mt-1 font-medium">
                {customer.abn}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">
                Email
              </dt>
              <dd className="mt-1 break-all font-medium">
                {customer.email}
              </dd>
            </div>

            <div>
              <dt className="text-muted-foreground">
                Order date
              </dt>
              <dd className="mt-1 font-medium">
                {orderDate}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">
                Delivery address
              </dt>

              <dd className="mt-1 font-medium">
                <div>{customer.shippingAddress.address1}</div>
                <div>
                  {customer.shippingAddress.city},{" "}
                  {customer.shippingAddress.province}{" "}
                  {customer.shippingAddress.zip}
                </div>
                <div>{customer.shippingAddress.country}</div>
              </dd>
            </div>
          </dl>
        </section>

        {/* Items */}
        <section className="panel p-6 sm:p-8">
          <h2 className="text-lg font-semibold">
            Items ordered
          </h2>

          <div className="mt-5 divide-y">
            {summaryLines.map((line) => (
              <div
                key={line.productId}
                className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium">
                    {line.name}
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Quantity: {line.quantity}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(
                      line.unitPrice,
                      form.currency,
                    )}{" "}
                    / inner
                  </p>
                </div>

                <p className="shrink-0 font-medium tabular-nums">
                  {formatCurrency(
                    line.subtotal,
                    form.currency,
                  )}
                </p>
              </div>
            ))}
          </div>

          <Separator className="my-5" />

          <div className="ml-auto max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Subtotal
              </span>

              <span className="font-medium tabular-nums">
                {formatCurrency(subtotal, form.currency)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">
                GST
              </span>

              <span className="font-medium tabular-nums">
                {formatCurrency(gst, form.currency)}
              </span>
            </div>

            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>

              <span className="tabular-nums">
                {formatCurrency(total, form.currency)}
              </span>
            </div>
          </div>
        </section>

        {/* Customer signature */}
        {signature && (
          <section className="panel p-6 sm:p-8">
            <h2 className="text-lg font-semibold">
              Customer signature
            </h2>

            <div className="mt-4 overflow-hidden rounded-md border bg-white p-3">
              <img
                src={signature}
                alt="Customer digital signature"
                className="h-28 w-full object-contain"
              />
            </div>
          </section>
        )}

        {/* Payload sent */}
        <section className="panel p-6 sm:p-8">
          <h2 className="text-lg font-semibold">
            Submitted payload
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            The order data submitted to the order service.
          </p>

          <details className="mt-5 rounded-lg border">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
              View payload
            </summary>

            <pre className="max-h-[500px] overflow-auto border-t bg-muted/30 p-4 text-xs leading-relaxed">
              {JSON.stringify(result.requestPayload, null, 2)}
            </pre>
          </details>
        </section>

        {/* Backend response */}
        <section className="panel p-6 sm:p-8">
          <h2 className="text-lg font-semibold">
            Order service response
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            The response returned after submitting the order.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">
                Status
              </p>

              <p
                className={cn(
                  "mt-1 font-medium",
                  success
                    ? "text-success"
                    : "text-destructive",
                )}
              >
                {result.status}
              </p>
            </div>

            {result.orderReference ? (
              <div>
                <p className="text-sm text-muted-foreground">
                  Order reference
                </p>

                <p className="mt-1 font-medium">
                  {result.orderReference}
                </p>
              </div>
            ) : null}
          </div>

          <details className="mt-5 rounded-lg border">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
              View response payload
            </summary>

            <pre className="max-h-[500px] overflow-auto border-t bg-muted/30 p-4 text-xs leading-relaxed">
              {JSON.stringify(result.responsePayload, null, 2)}
            </pre>
          </details>
        </section>

        {/* Actions */}
        <div className="flex justify-center pb-4">
          <Button
            variant="outline"
            onClick={() => {
              setPhase("form");
              setResult(null);
              setFormError(null);
              setBusyMessage(null);
              setLines([]);
              setStarterBundleType(null);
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

          <div className="mt-6 grid gap-5 sm:grid-cols-1">
            <Field
              id="orderedBefore"
              label="Have you ordered from us before?"
              error={errors["orderedBefore"]}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="orderedBefore"
                    value="No"
                    required
                    checked={customer.orderedBefore === "No"}
                    onChange={() => setField("orderedBefore", "No")}
                    className="size-4 accent-primary"
                  />
                  No, this is my first order
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="orderedBefore"
                    value="Yes"
                    required
                    checked={customer.orderedBefore === "Yes"}
                    onChange={() => setField("orderedBefore", "Yes")}
                    className="size-4 accent-primary"
                  />
                  Yes, I've ordered before
                </label>
              </div>
            </Field>
          </div>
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

            <Field
              id="abn"
              label="ABN"
              error={errors["abn"]}
              hint="11 digits"
            >
              <Input
                id="abn"
                value={customer.abn}
                onChange={(e) => setField("abn", e.target.value)}
                placeholder="12 345 678 901"
                inputMode="numeric"
                maxLength={20}
              />
            </Field>

            {customer.orderedBefore !== "Yes" && (
              <Field
                id="aphraNumber"
                label="AHPRA number"
                error={errors["aphraNumber"]}
              >
                <Input
                  id="aphraNumber"
                  value={customer.aphraNumber}
                  onChange={(e) =>
                    setField("aphraNumber", e.target.value)
                  }
                  placeholder="PHA0001234567"
                  maxLength={32}
                />
              </Field>
            )}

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
          </div>
          <div className="grid gap-4 sm:grid-cols-1">
            <AddressAutocomplete
              onSelect={(address) => {
                setCustomer((current) => ({
                  ...current,
                  shippingAddress: {
                    ...current.shippingAddress,
                    ...address,
                  },
                }));

                // Clear address validation errors after selecting a suggestion.
                setErrors((current) => {
                  const next = { ...current };

                  delete next["shippingAddress.address1"];
                  delete next["shippingAddress.city"];
                  delete next["shippingAddress.province"];
                  delete next["shippingAddress.zip"];
                  delete next["shippingAddress.country"];

                  return next;
                });
              }}
            />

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
        </section>

        
        {/* Digital signature */}
        <section className="panel p-6 sm:p-8">
          <h2 className="text-xl">Digital signature</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Please sign below to confirm your order details.
          </p>

          <div className="mt-5">
            <SignaturePad
              onChange={(value) => {
                setSignature(value);

                if (value) {
                  setErrors((current) => {
                    const next = { ...current };
                    delete next["signature"];
                    return next;
                  });
                }
              }}
            />
          </div>

          {errors["signature"] && (
            <p className="mt-2 text-sm text-destructive">
              {errors["signature"]}
            </p>
          )}

          <p className="mt-3 text-xs text-muted-foreground">
            Your signature is required before you can proceed to order review.
          </p>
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
                Choose your products or Starter Bundle
              </Label>

              <p className="mt-1 text-sm text-muted-foreground">
                Select one of the fixed bundles below, or choose individual products.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(Object.entries(STARTER_BUNDLES) as [
                StarterBundleType,
                (typeof STARTER_BUNDLES)[StarterBundleType],
              ][]).map(([bundleType, bundle]) => {
                const selected = starterBundleType === bundleType;

                return (
                  <button
                    key={bundleType}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setStarterBundleType(selected ? null : bundleType);

                      if (!selected) {
                        setLines([]);
                      }
                    }}
                    className={`rounded-lg border p-4 text-left transition ${
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary"
                        : "hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{bundle.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {bundle.schedule}
                        </p>
                      </div>

                      <input
                        type="radio"
                        checked={selected}
                        readOnly
                        tabIndex={-1}
                        aria-label={`Select ${bundle.name}`}
                        className="mt-1 size-4 accent-primary"
                      />
                    </div>

                    <p className="mt-4 text-lg font-semibold">
                      $162.52 AUD
                      <span className="ml-1 text-sm font-normal text-muted-foreground">
                        ex GST
                      </span>
                    </p>

                    <div className="mt-4 space-y-1.5 border-t pt-3 text-sm">
                      {bundle.items.map((item) => {
                        const product = form.products.find(
                          (p) => p.productId === item.productId,
                        );

                        return (
                          <div
                            key={item.productId}
                            className="flex items-center justify-between gap-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background">
                                {product?.imageUrl ? (
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    className="size-full object-contain"
                                    loading="lazy"
                                  />
                                ) : (
                                  <span className="px-1 text-center text-[9px] text-muted-foreground">
                                    No image
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium leading-tight">
                                  {product?.name ?? item.productId}
                                </p>
                                {product?.nicotineStrength ? (
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {product.nicotineStrength}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <span className="shrink-0 font-medium">
                              × {item.quantity}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 space-y-2 border-t pt-3 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">⁠RRP $ (inc. GST):</span>
                        <span className="font-medium tabular-nums">$857.61</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">RRP $ (exc. GST):</span>
                        <span className="font-medium tabular-nums">$812.62</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Cost $ (exc. GST):</span>
                        <span className="font-semibold tabular-nums">$162.52</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">⁠Margin % (exc. GST):</span>
                        <span className="font-semibold tabular-nums">80%</span>
                      </div>
                    </div>

                    <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                      39 total units · Maximum 1 order per pharmacy
                    </p>
                  </button>
                );
              })}
            </div>

            {isStarterBundle && missingBundleProducts.length > 0 && (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                This bundle cannot be ordered yet because some products are
                missing from the product catalogue. Please contact Vapelabs.
              </p>
            )}

            {isStarterBundle && (
              <div className="rounded-lg border bg-muted/30 p-4">
                <h3 className="font-semibold">Selected bundle contents</h3>

                <div className="mt-3 space-y-2 text-sm">
                  {starterBundleProducts.map(({ product, quantity }) => (
                    <div
                      key={product.productId}
                      className="flex items-center justify-between gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="size-full object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <span className="px-1 text-center text-[9px] text-muted-foreground">
                              No image
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium leading-tight">{product.name}</p>
                          {product.nicotineStrength ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {product.nicotineStrength}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <span className="shrink-0 font-medium">× {quantity}</span>
                    </div>
                  ))}
                </div>

                <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
                  Individual product selection is disabled while a bundle is selected.
                </p>
              </div>
            )}

            {!isStarterBundle && (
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
            )}

            {errors["items"] && (
              <p className="text-sm text-destructive">{errors["items"]}</p>
            )}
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

          {signature && (
            <div className="mt-6">
              <Separator className="mb-5" />

              <h3 className="text-sm font-semibold">
                Customer signature
              </h3>

              <div className="mt-3 overflow-hidden rounded-md border bg-white p-3">
                <img
                  src={signature}
                  alt="Customer digital signature"
                  className="h-28 w-full object-contain"
                />
              </div>
            </div>
          )}
        </div>
        <Button type="submit" className="mt-6 h-11 w-full">
          Review order
        </Button>
      </aside>
    </form>
  );
}