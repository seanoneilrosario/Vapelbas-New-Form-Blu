import { z } from "zod";
import { customerSchema } from "./customer";

/**
 * A single product line sent by the browser.
 *
 * The browser sends only the product identity and quantity.
 * Prices are resolved server-side.
 */
export const orderLineInputSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1),
});

/**
 * What the browser is allowed to send.
 *
 * No prices are accepted from the browser.
 * The server resolves prices from the authoritative form configuration.
 */
export const orderSubmissionSchema = z.object({
  slug: z.string().trim().min(1).max(120),

  customer: customerSchema,

  items: z
    .array(orderLineInputSchema)
    .min(1, "Add at least one product to your order."),

  idempotencyKey: z.string().trim().min(1).max(200),
});

export type OrderSubmission = z.infer<
  typeof orderSubmissionSchema
>;

export type OrderLineInput = z.infer<
  typeof orderLineInputSchema
>;