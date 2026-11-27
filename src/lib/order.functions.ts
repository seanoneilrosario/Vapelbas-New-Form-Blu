import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { round2, todayISO, DEFAULT_CURRENCY } from "./config";
import type {
  OrderFormProduct,
  OrderItem,
  OrderPayload,
  PublicOrderForm,
} from "./api/types";
import { orderSubmissionSchema } from "./validation/order";

/**
 * Public server API for the order flow.
 *
 * Pricing rule:
 * The browser sends product ids and quantities only.
 * Unit prices, subtotals and the total are always resolved here
 * from the authoritative form configuration.
 *
 * No payment processing is performed.
 */

const slugSchema = z.object({
  slug: z.string().trim().min(1).max(120),
});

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

    // SKU and internal cost price are intentionally omitted
    // from the public response.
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

      consumerUnitsPerUom: p.consumerUnitsPerUom,
    })),
  };
}

export const listOrderForms = createServerFn({
  method: "GET",
}).handler(async () => {
  const { listForms } = await import("./api/forms.server");

  const forms = await listForms();

  return forms.map((f) => ({
    name: f.name,
    slug: f.slug,
    productCount: f.products.length,
  }));
});

export const getOrderForm = createServerFn({
  method: "GET",
})
  .inputValidator((input: unknown) => slugSchema.parse(input))
  .handler(async ({ data }): Promise<PublicOrderForm | null> => {
    const { getFormBySlug } = await import("./api/forms.server");

    const form = await getFormBySlug(data.slug);

    return form ? toPublicForm(form) : null;
  });

/**
 * Re-price and validate an order against the authoritative
 * server-side product configuration.
 */
async function priceOrder(
  submission: z.infer<typeof orderSubmissionSchema>,
) {
  const { getFormBySlug } = await import("./api/forms.server");

  const form = await getFormBySlug(submission.slug);

  if (!form) {
    throw new Error("This order form is no longer available.");
  }

  const items: OrderItem[] = [];

  for (const line of submission.items) {
    const product = form.products.find(
      (p) =>
        p.productId === line.productId &&
        (line.variantId === undefined ||
          p.variantId === line.variantId),
    );

    if (!product) {
      throw new Error(
        "One of the selected products is no longer available.",
      );
    }

    const consumerQuantity = Number(line.quantity);
    const consumerUnitsPerUom = Number(product.consumerUnitsPerUom);

    if (
      !Number.isInteger(consumerQuantity) ||
      consumerQuantity <= 0
    ) {
      throw new Error(
        `Invalid quantity for ${product.name}.`,
      );
    }

    if (
      !Number.isInteger(consumerUnitsPerUom) ||
      consumerUnitsPerUom <= 0
    ) {
      throw new Error(
        `Invalid consumer-unit configuration for ${product.name}.`,
      );
    }

    // Payload quantity is consumer units.
    // Convert back to inners/UOMs for pricing.
    if (consumerQuantity % consumerUnitsPerUom !== 0) {
      throw new Error(
        `${product.name} must be ordered in multiples of ${consumerUnitsPerUom} consumer units.`,
      );
    }

    const uomQuantity =
      consumerQuantity / consumerUnitsPerUom;

    const unitPrice = round2(product.price);

    const existing = items.find(
      (item) => item.productId === product.productId,
    );

    if (existing) {
      existing.quantity += consumerQuantity;
      existing.subtotal = round2(
        unitPrice *
          (existing.quantity / consumerUnitsPerUom),
      );
      continue;
    }

    items.push({
      productId: product.productId,
      ...(product.variantId
        ? { variantId: product.variantId }
        : {}),
      sku: product.sku,
      productName: product.name,
      ...(product.description
        ? { description: product.description }
        : {}),
      // Keep quantity as consumer units in the backend payload.
      quantity: consumerQuantity,
      unitPrice,
      // Price is per inner/UOM.
      subtotal: round2(unitPrice * uomQuantity),
    });
  }

  const subtotal = round2(
    items.reduce((sum, item) => sum + item.subtotal, 0),
  );

  const gst = round2(subtotal * 0.1);
  const total = round2(subtotal + gst);

  const payload: OrderPayload = {
    orderDate: todayISO(),
    formId: form.id,

    ...submission.customer,

    signature: submission.signature,

    items,
    subtotal,
    gst,
    total,
    currency: form.currency ?? DEFAULT_CURRENCY,

    idempotencyKey: submission.idempotencyKey,
  };

  return payload;
}

/**
 * Submit an order.
 *
 * There is no payment step.
 *
 * Flow:
 *
 * Browser
 *   ↓
 * Validate submission
 *   ↓
 * Re-price using server configuration
 *   ↓
 * Send confirmed order to backend / Shopify
 *   ↓
 * Return order reference
 */
export const submitOrder = createServerFn({
  method: "POST",
})
  .inputValidator((input: unknown) =>
    orderSubmissionSchema.parse(input),
  )
  .handler(async ({ data }) => {
    const order = await priceOrder(data);

    const { sendConfirmedOrder } = await import(
      "./api/orders.server"
    );

    try {
      const result = await sendConfirmedOrder(order);

      return {
        status: "successful" as const,
        orderReference: result.orderReference ?? null,
      };
    } catch (err) {
      console.error("[orders] backend submission failed", err);

      throw new Error(
        "We couldn't submit your order. Please try again shortly.",
      );
    }
  });