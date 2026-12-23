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
const STARTER_BUNDLE_PRICE = 162.52;

const STARTER_BUNDLES = {
  "pharmacist-only": [
    { productId: "blu-device", quantity: 6 },
    { productId: "blu-starter-kit-mint-18-5", quantity: 5 },
    { productId: "blu-starter-kit-menthol-18-5", quantity: 5 },
    { productId: "blu-starter-kit-tobacco-18-5", quantity: 5 },
    { productId: "blu-mint-pods-18-5", quantity: 8 },
    { productId: "blu-menthol-pods-18-5", quantity: 5 },
    { productId: "blu-tobacco-pods-18-5", quantity: 5 },
  ],
  "prescription-only": [
    { productId: "blu-device", quantity: 6 },
    { productId: "blu-starter-kit-mint-26-5", quantity: 5 },
    { productId: "blu-starter-kit-menthol-26-5", quantity: 5 },
    { productId: "blu-starter-kit-tobacco-18-5", quantity: 5 },
    { productId: "blu-mint-pods-26-5", quantity: 8 },
    { productId: "blu-menthol-pods-26-5", quantity: 5 },
    { productId: "blu-tobacco-pods-18-5", quantity: 5 },
  ],
} as const;

async function priceOrder(
  submission: z.infer<typeof orderSubmissionSchema>,
) {
  const { getFormBySlug } = await import("./api/forms.server");

  const form = await getFormBySlug(submission.slug);

  if (!form) {
    throw new Error("This order form is no longer available.");
  }

  // Build a map of submitted quantities.
  const submittedQuantities = new Map<string, number>();

  for (const line of submission.items) {
    const key = line.productId;
    submittedQuantities.set(
      key,
      (submittedQuantities.get(key) ?? 0) + line.quantity,
    );
  }

  if (submission.isStarterBundle) {
    const bundleType = submission.starterBundleType;

    if (!bundleType || !(bundleType in STARTER_BUNDLES)) {
      throw new Error("Invalid Starter Bundle type.");
    }

    const expectedItems = STARTER_BUNDLES[bundleType];

    console.log("[Starter Bundle Debug]", {
      bundleType: submission.starterBundleType,
      expectedItems,
      submittedItems: submission.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
      submittedQuantities: Object.fromEntries(submittedQuantities),
    });

    // A bundle must contain exactly the seven configured products.
    // Reject duplicate product lines rather than combining them.
    if (
      submission.items.length !== expectedItems.length ||
      submittedQuantities.size !== expectedItems.length
    ) {
      throw new Error("Invalid Starter Bundle contents.");
    }

    for (const expected of expectedItems) {
      if (
        submittedQuantities.get(expected.productId) !==
        expected.quantity
      ) {
        throw new Error("Invalid Starter Bundle quantities.");
      }
    }

    for (const line of submission.items) {
      const expected = expectedItems.find(
        (item) => item.productId === line.productId,
      );

      const product = form.products.find(
        (p) =>
          p.productId === line.productId &&
          p.variantId === line.variantId,
      );

      if (!expected || !product) {
        throw new Error(
          "A Starter Bundle product or variant is unavailable.",
        );
      }

      // All seven configured bundle products must use
      // one consumer unit per UOM.
      if (product.consumerUnitsPerUom !== 1) {
        throw new Error(
          `Unexpected UOM configuration for ${product.name}.`,
        );
      }
    }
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
    const consumerUnitsPerUom = Number(
      product.consumerUnitsPerUom,
    );

    if (
      !Number.isInteger(consumerQuantity) ||
      consumerQuantity <= 0
    ) {
      throw new Error(`Invalid quantity for ${product.name}.`);
    }

    if (
      !Number.isInteger(consumerUnitsPerUom) ||
      consumerUnitsPerUom <= 0
    ) {
      throw new Error(
        `Invalid consumer-unit configuration for ${product.name}.`,
      );
    }

    if (consumerQuantity % consumerUnitsPerUom !== 0) {
      throw new Error(
        `${product.name} must be ordered in multiples of ${consumerUnitsPerUom} consumer units.`,
      );
    }

    const uomQuantity =
      consumerQuantity / consumerUnitsPerUom;

    const unitPrice = round2(product.price);

    const existing = items.find(
      (item) =>
        item.productId === product.productId &&
        item.variantId === product.variantId,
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
      quantity: consumerQuantity,
      unitPrice,
      subtotal: round2(unitPrice * uomQuantity),
    });
  }

  // Apply fixed bundle price on the server.
  const finalItems = submission.isStarterBundle
    ? allocateBundlePrices(items, STARTER_BUNDLE_PRICE)
    : items;

  const subtotal = round2(
    finalItems.reduce(
      (sum, item) => sum + item.subtotal,
      0,
    ),
  );

  if (
    submission.isStarterBundle &&
    Math.round(subtotal * 100) !==
      Math.round(STARTER_BUNDLE_PRICE * 100)
  ) {
    throw new Error(
      "Starter Bundle pricing calculation failed.",
    );
  }

  const gst = round2(subtotal * 0.1);
  const total = round2(subtotal + gst);

  const payload: OrderPayload = {
    orderDate: todayISO(),
    formId: form.id,

    ...submission.customer,

    signature: submission.signature,

    items: finalItems,
    subtotal,
    gst,
    total,
    currency: form.currency ?? DEFAULT_CURRENCY,

    idempotencyKey: submission.idempotencyKey,

    isStarterBundle: submission.isStarterBundle,
    ...(submission.isStarterBundle && submission.starterBundleType
      ? { starterBundleType: submission.starterBundleType }
      : {}),
  };

  return payload;
}


function allocateBundlePrices(
  items: OrderItem[],
  targetPrice: number,
): OrderItem[] {
  const units = items.flatMap((item, itemIndex) => {
    return Array.from({ length: item.quantity }, () => ({
      itemIndex,
      originalPriceCents: Math.round(item.unitPrice * 100),
    }));
  });

  const originalTotalCents = units.reduce(
    (sum, unit) => sum + unit.originalPriceCents,
    0,
  );

  const targetCents = Math.round(targetPrice * 100);

  if (originalTotalCents <= 0 || units.length === 0) {
    throw new Error("Invalid Starter Bundle pricing configuration.");
  }

  const allocations = units.map((unit, index) => {
    const exact =
      (unit.originalPriceCents * targetCents) /
      originalTotalCents;

    return {
      index,
      cents: Math.floor(exact),
      remainder: exact - Math.floor(exact),
    };
  });

  let remainingCents =
    targetCents -
    allocations.reduce((sum, allocation) => sum + allocation.cents, 0);

  allocations
    .slice()
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, remainingCents)
    .forEach((allocation) => {
      allocations[allocation.index].cents += 1;
    });

  const grouped = new Map<string, OrderItem>();

  units.forEach((unit, index) => {
    const originalItem = items[unit.itemIndex];
    const unitPrice = allocations[index].cents / 100;

    const key = [
      originalItem.productId,
      originalItem.variantId ?? "",
      unitPrice.toFixed(2),
    ].join(":");

    const existing = grouped.get(key);

    if (existing) {
      existing.quantity += 1;
      existing.subtotal = round2(
        existing.quantity * unitPrice,
      );
    } else {
      grouped.set(key, {
        ...originalItem,
        quantity: 1,
        unitPrice,
        subtotal: unitPrice,
      });
    }
  });

  return Array.from(grouped.values());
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
    } catch (error) {
      throw error;
    }
  });