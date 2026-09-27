import { z } from "zod";
import { customerSchema } from "./customer";

export const paymentMethodSchema = z.enum(["eway", "paypal"]);

/**
 * What the browser is allowed to send. Note it carries NO prices: the server
 * resolves unit prices from the form configuration so the client can never
 * influence what is charged.
 */
export const orderLineInputSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1, { message: "Quantity must be at least 1" }).max(9999),
});

export const orderSubmissionSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  customer: customerSchema,
  items: z.array(orderLineInputSchema).min(1, { message: "Add at least one product" }),
  paymentMethod: paymentMethodSchema,
  idempotencyKey: z.string().trim().min(8).max(100),
});

export type OrderSubmission = z.infer<typeof orderSubmissionSchema>;
export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
