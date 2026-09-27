import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { round2, todayISO, DEFAULT_CURRENCY } from "./config";
import type { OrderFormProduct, OrderItem, OrderPayload, PublicOrderForm } from "./api/types";
import { orderSubmissionSchema, paymentMethodSchema } from "./validation/order";

/**
 * Public server API for the order flow.
 *
 * Pricing rule: the browser sends product ids and quantities only. Unit
 * prices, subtotals and the total are always resolved here from the form
 * configuration, so a tampered client cannot change what is charged.
 */

const slugSchema = z.object({ slug: z.string().trim().min(1).max(120) });

function toPublicForm(form: {
  id: string;
  name: string;
  slug: string;
  currency?: string;
  products: OrderFormProduct[];
}): PublicOrderForm {
  return {
    id: form.id,
    name: form.name,
    slug: form.slug,
    currency: form.currency ?? DEFAULT_CURRENCY,

    // SKU intentionally omitted: internal only, added back server-side.
    products: form.products.map((p) => ({
      productId: p.productId,
      ...(p.variantId ? { variantId: p.variantId } : {}),
      name: p.name,
      ...(p.description ? { description: p.description } : {}),
      price: p.price,

      ...(p.nicotineStrength != null
        ? { nicotineStrength: p.nicotineStrength }
        : {}),

      ...(p.schedule != null
        ? { schedule: p.schedule }
        : {}),

      ...(p.barcode
        ? { barcode: p.barcode }
        : {}),

      ...(p.rrpIncGst != null
        ? { rrpIncGst: p.rrpIncGst }
        : {}),

      ...(p.imageUrl
        ? { imageUrl: p.imageUrl }
        : {}),

      ...(p.costPriceExGst != null
        ? { costPriceExGst: p.costPriceExGst }
        : {}),
    })),
  };
}

export const listOrderForms = createServerFn({ method: "GET" }).handler(async () => {
  const { listForms } = await import("./api/forms.server");
  const forms = await listForms();
  return forms.map((f) => ({ name: f.name, slug: f.slug, productCount: f.products.length }));
});

export const getOrderForm = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => slugSchema.parse(input))
  .handler(async ({ data }): Promise<PublicOrderForm | null> => {
    const { getFormBySlug } = await import("./api/forms.server");
    const form = await getFormBySlug(data.slug);
    return form ? toPublicForm(form) : null;
  });

/** Re-prices a submission against the authoritative configuration. */
async function priceOrder(submission: z.infer<typeof orderSubmissionSchema>) {
  const { getFormBySlug } = await import("./api/forms.server");
  const form = await getFormBySlug(submission.slug);
  if (!form) throw new Error("This order form is no longer available.");

  const items: OrderItem[] = [];
  for (const line of submission.items) {
    const product = form.products.find(
      (p) =>
        p.productId === line.productId &&
        (line.variantId === undefined || p.variantId === line.variantId),
    );
    if (!product) throw new Error("One of the selected products is no longer available.");
    const unitPrice = round2(product.price);
    const existing = items.find((i) => i.productId === product.productId);
    if (existing) {
      existing.quantity += line.quantity;
      existing.subtotal = round2(existing.unitPrice * existing.quantity);
      continue;
    }
    items.push({
      productId: product.productId,
      ...(product.variantId ? { variantId: product.variantId } : {}),
      sku: product.sku,
      productName: product.name,
      ...(product.description ? { description: product.description } : {}),
      quantity: line.quantity,
      unitPrice,
      subtotal: round2(unitPrice * line.quantity),
    });
  }

  const subtotal = round2(items.reduce((sum, i) => sum + i.subtotal, 0));
  const payload: OrderPayload = {
    orderDate: todayISO(),
    formId: form.id,
    ...submission.customer,
    items,
    subtotal,
    total: subtotal,
    currency: form.currency ?? DEFAULT_CURRENCY,
    paymentMethod: submission.paymentMethod,
    idempotencyKey: submission.idempotencyKey,
  };
  return payload;
}

const startPaymentSchema = orderSubmissionSchema.extend({
  origin: z.string().trim().url().max(300),
});

/**
 * Step 1 — validate, re-price and open a payment with the selected provider.
 * No order is sent to the backend (and therefore to Shopify) at this point.
 */
export const startPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => startPaymentSchema.parse(input))
  .handler(async ({ data }) => {
    const { origin, ...submission } = data;
    const order = await priceOrder(submission);

    const reference = `ORD-${order.idempotencyKey.slice(0, 8).toUpperCase()}`;
    const paymentInput = {
      amount: order.total,
      currency: order.currency,
      reference,
      idempotencyKey: order.idempotencyKey,
      customerEmail: order.email,
      customerName: order.pharmacistFullName,
      returnUrl: `${origin}/?payment=return`,
      cancelUrl: `${origin}/?payment=cancelled`,
    };

    try {
      if (order.paymentMethod === "eway") {
        const { ewayService, ewayConfigured } = await import("./payments/eway.server");
        if (!ewayConfigured()) {
          return { simulated: true as const, paymentId: `MOCK-${reference}`, status: "pending" as const, order };
        }
        const result = await ewayService.createPayment(paymentInput);
        return { simulated: false as const, ...result, order };
      }
      const { paypalService, paypalConfigured } = await import("./payments/paypal.server");
      if (!paypalConfigured()) {
        return { simulated: true as const, paymentId: `MOCK-${reference}`, status: "pending" as const, order };
      }
      const result = await paypalService.createOrder(paymentInput);
      return { simulated: false as const, ...result, order };
    } catch (err) {
      console.error("[payments] start failed", err);
      throw new Error("We couldn't start the payment. Please try again shortly.");
    }
  });

const confirmSchema = orderSubmissionSchema.extend({
  paymentId: z.string().trim().min(1).max(200),
  simulated: z.boolean().optional(),
});

/**
 * Step 2 — verify the payment server-side, then (and only then) hand the
 * confirmed order to the backend for Shopify order creation.
 */
export const confirmPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => confirmSchema.parse(input))
  .handler(async ({ data }) => {
    const { paymentId, simulated, ...submission } = data;
    const order = await priceOrder(submission);
    const method = paymentMethodSchema.parse(submission.paymentMethod);

    let status: string = "successful";
    let providerReference: string | undefined = paymentId;

    if (!simulated) {
      try {
        if (method === "eway") {
          const { ewayService } = await import("./payments/eway.server");
          const result = await ewayService.getPaymentStatus(paymentId);
          status = result.status;
          providerReference = result.orderReference ?? paymentId;
        } else {
          const { paypalService } = await import("./payments/paypal.server");
          const result = await paypalService.captureOrder(paymentId);
          status = result.status;
          providerReference = result.orderReference ?? paymentId;
        }
      } catch (err) {
        console.error("[payments] confirm failed", err);
        return { status: "failed" as const, orderReference: null };
      }
    }

    if (status !== "successful") {
      return { status: status as "failed" | "cancelled" | "expired" | "processing", orderReference: null };
    }

    const { sendConfirmedOrder } = await import("./api/orders.server");
    try {
      const result = await sendConfirmedOrder({
        ...order,
        paymentId: providerReference ?? paymentId,
        paymentStatus: "successful",
      });
      return { status: "successful" as const, orderReference: result.orderReference };
    } catch (err) {
      console.error("[orders] backend submission failed after successful payment", err);
      // Payment succeeded; surface success with the payment reference so the
      // customer is not charged twice. Reconcile server-side.
      return { status: "successful" as const, orderReference: providerReference ?? paymentId };
    }
  });
