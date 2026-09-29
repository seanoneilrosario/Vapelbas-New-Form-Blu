import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

type ConfirmationItem = {
  productId?: string;
  productName?: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type ConfirmationData = {
  orderDate: string;
  formId: string;
  pharmacistFullName: string;
  pharmacyName: string;
  aphraNumber: string;
  abn: string;
  shippingAddress: {
    address1: string;
    city: string;
    province: string;
    zip: string;
    country: string;
  };
  email: string;
  items: ConfirmationItem[];
  subtotal: number;
  gst: number;
  total: number;
  currency: string;

  // Backend response
  response?: {
    success?: boolean;
    orderId?: string | number;
    orderNumber?: string | number;
    name?: string;
    status?: string;
    financialStatus?: string;
    shopifyOrderId?: string | number;
    shopifyOrderNumber?: string | number;
    [key: string]: unknown;
  };
};

export const Route = createFileRoute("/confirmation")({
  component: ConfirmationPage,
});

function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
  }).format(value);
}

function ConfirmationPage() {
  const [order, setOrder] = useState<ConfirmationData | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("vapelabsOrderConfirmation");

    if (!stored) {
      return;
    }

    try {
      setOrder(JSON.parse(stored));
    } catch {
      sessionStorage.removeItem("vapelabsOrderConfirmation");
    }
  }, []);

  if (!order) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-xl border bg-card p-8 text-center shadow-card">
            <h1 className="text-2xl font-semibold">
              Order confirmation unavailable
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              We couldn't find the details for this order confirmation.
            </p>

            <Link
              to="/"
              className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Return to order form
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <section className="rounded-xl border bg-card p-6 shadow-card sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
              ✓
            </div>

            <div>
              <p className="text-sm font-medium text-success">
                Order submitted successfully
              </p>

              <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                Thank you for your order
              </h1>

              <p className="mt-2 text-sm text-muted-foreground">
                Your pharmacy order has been submitted successfully.
                A confirmation has been sent to{" "}
                <span className="font-medium text-foreground">
                  {order.email}
                </span>
                .
              </p>
            </div>
          </div>

          {(order.response?.orderNumber ||
            order.response?.shopifyOrderNumber ||
            order.response?.name ||
            order.response?.shopifyOrderId) && (
            <div className="mt-6 rounded-lg bg-muted/50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Order reference
              </p>

              <p className="mt-1 text-lg font-semibold">
                {String(
                  order.response.shopifyOrderNumber ??
                    order.response.orderNumber ??
                    order.response.name ??
                    order.response.shopifyOrderId,
                )}
              </p>
            </div>
          )}
        </section>

        {/* Customer details */}
        <section className="rounded-xl border bg-card p-6 shadow-card sm:p-8">
          <h2 className="text-lg font-semibold">Order details</h2>

          <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">
                Pharmacist
              </dt>
              <dd className="mt-1 font-medium">
                {order.pharmacistFullName}
              </dd>
            </div>

            <div>
              <dt className="text-sm text-muted-foreground">
                Pharmacy
              </dt>
              <dd className="mt-1 font-medium">
                {order.pharmacyName}
              </dd>
            </div>

            <div>
              <dt className="text-sm text-muted-foreground">
                AHPRA number
              </dt>
              <dd className="mt-1 font-medium">
                {order.aphraNumber}
              </dd>
            </div>

            <div>
              <dt className="text-sm text-muted-foreground">
                ABN
              </dt>
              <dd className="mt-1 font-medium">
                {order.abn}
              </dd>
            </div>

            <div>
              <dt className="text-sm text-muted-foreground">
                Order date
              </dt>
              <dd className="mt-1 font-medium">
                {order.orderDate}
              </dd>
            </div>

            <div>
              <dt className="text-sm text-muted-foreground">
                Email
              </dt>
              <dd className="mt-1 break-all font-medium">
                {order.email}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-sm text-muted-foreground">
                Delivery address
              </dt>

              <dd className="mt-1 font-medium">
                <div>{order.shippingAddress.address1}</div>
                <div>
                  {order.shippingAddress.city},{" "}
                  {order.shippingAddress.province}{" "}
                  {order.shippingAddress.zip}
                </div>
                <div>{order.shippingAddress.country}</div>
              </dd>
            </div>
          </dl>
        </section>

        {/* Items */}
        <section className="rounded-xl border bg-card p-6 shadow-card sm:p-8">
          <h2 className="text-lg font-semibold">Items ordered</h2>

          <div className="mt-5 divide-y">
            {order.items.map((item, index) => (
              <div
                key={`${item.productId ?? item.productName}-${index}`}
                className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {item.productName}
                  </p>

                  {item.description && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  )}

                  <p className="mt-1 text-sm text-muted-foreground">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-medium tabular-nums">
                    {formatCurrency(
                      item.subtotal,
                      order.currency,
                    )}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(
                      item.unitPrice,
                      order.currency,
                    )}{" "}
                    / inner
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t pt-4">
            <div className="ml-auto max-w-xs space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Subtotal
                </span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(
                    order.subtotal,
                    order.currency,
                  )}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  GST
                </span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(order.gst, order.currency)}
                </span>
              </div>

              <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatCurrency(order.total, order.currency)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Backend response */}
        {order.response && (
          <section className="rounded-xl border bg-card p-6 shadow-card sm:p-8">
            <h2 className="text-lg font-semibold">
              Order submission response
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Details returned by the order backend after submission.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {order.response.success !== undefined && (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Status
                  </p>
                  <p className="mt-1 font-medium">
                    {order.response.success
                      ? "Successful"
                      : "Unsuccessful"}
                  </p>
                </div>
              )}

              {order.response.status !== undefined && (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Backend status
                  </p>
                  <p className="mt-1 font-medium">
                    {String(order.response.status)}
                  </p>
                </div>
              )}

              {order.response.financialStatus !== undefined && (
                <div>
                  <p className="text-sm text-muted-foreground">
                    Financial status
                  </p>
                  <p className="mt-1 font-medium">
                    {String(order.response.financialStatus)}
                  </p>
                </div>
              )}
            </div>

            <details className="mt-5 rounded-lg border">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                View response payload
              </summary>

              <pre className="overflow-x-auto border-t bg-muted/30 p-4 text-xs leading-relaxed">
                {JSON.stringify(order.response, null, 2)}
              </pre>
            </details>
          </section>
        )}

        {/* Back */}
        <div className="flex justify-center pb-4">
          <Link
            to="/"
            className="rounded-lg border bg-card px-5 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            Place another order
          </Link>
        </div>
      </div>
    </main>
  );
}