
import { z } from "zod";
import { customerSchema } from "./customer";

export const orderLineInputSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1),
});

export const orderSubmissionSchema = z.object({
  slug: z.string().trim().min(1).max(120),

  customer: customerSchema,

  items: z
    .array(orderLineInputSchema)
    .min(1, "Add at least one product to your order."),

  // Required PNG signature from the signature pad.
  signature: z
    .string()
    .min(1, "Please provide your signature to confirm the order.")
    .max(1_500_000, "Signature image is too large.")
    .regex(
      /^data:image\/png;base64,/,
      "Invalid signature image.",
    ),

  idempotencyKey: z.string().trim().min(1).max(200),
});

export type OrderSubmission = z.infer<
  typeof orderSubmissionSchema
>;

export type OrderLineInput = z.infer<
  typeof orderLineInputSchema
>;
