import { z } from "zod";

export const aphraSchema = z
  .string()
  .trim()
  .min(1, { message: "AHPRA number is required" })
  .max(32, { message: "AHPRA number is too long" });

export function isValidAbn(raw: string): boolean {
  const digits = raw.replace(/\s/g, "");
  if (!/^\d{11}$/.test(digits)) return false;

  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];

  const sum = digits
    .split("")
    .map((d, i) => (Number(d) - (i === 0 ? 1 : 0)) * weights[i]!)
    .reduce((a, b) => a + b, 0);

  return sum % 89 === 0;
}

export const abnSchema = z
  .string()
  .trim()
  .min(1, { message: "ABN is required" })
  .refine(isValidAbn, {
    message: "Enter a valid 11-digit ABN",
  });

export const customerSchema = z
  .object({
    pharmacistFullName: z
      .string()
      .trim()
      .min(2, { message: "Pharmacist full name is required" })
      .max(120),

    pharmacyName: z
      .string()
      .trim()
      .min(2, { message: "Pharmacy name is required" })
      .max(120),

    orderedBefore: z.enum(["Yes", "No"], {
      error: "Please select whether you have ordered from us before.",
    }),

    // Keep these as strings so the form can always control the inputs.
    aphraNumber: z.string().trim(),
    abn: z.string().trim(),

    shippingAddress: z.object({
      address1: z.string().trim().min(1, {
        message: "Street address is required",
      }),
      city: z.string().trim().min(1, {
        message: "City / suburb is required",
      }),
      province: z.string().trim().min(1, {
        message: "State is required",
      }),
      zip: z.string().trim().min(1, {
        message: "Postcode is required",
      }),
      country: z.string().trim().min(1, {
        message: "Country is required",
      }),
    }),

    email: z
      .string()
      .trim()
      .email({ message: "Enter a valid email address" })
      .max(255),
  })
  .superRefine((customer, ctx) => {
    if (customer.orderedBefore === "No") {
      const aphraResult = aphraSchema.safeParse(customer.aphraNumber);

      if (!aphraResult.success) {
        ctx.addIssue({
          code: "custom",
          path: ["aphraNumber"],
          message: aphraResult.error.issues[0]?.message ?? "Enter a valid AHPRA number",
        });
      }

      const abnResult = abnSchema.safeParse(customer.abn);

      if (!abnResult.success) {
        ctx.addIssue({
          code: "custom",
          path: ["abn"],
          message: abnResult.error.issues[0]?.message ?? "Enter a valid ABN",
        });
      }
    }
  });

export type CustomerDetails = z.infer<typeof customerSchema>;
