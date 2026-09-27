import type { OrderPayload } from "./types";
import { backendConfigured, backendFetch } from "./client.server";

export type SubmitOrderResult = { orderReference: string; accepted: boolean };

/**
 * Sends a PAID order to your backend, which owns persistence and the
 * Shopify order creation. Never called before payment is confirmed.
 */
export async function sendConfirmedOrder(
  payload: OrderPayload & { paymentId: string; paymentStatus: string },
): Promise<SubmitOrderResult> {
  if (backendConfigured()) {
    return backendFetch<SubmitOrderResult>("/orders", { method: "POST", body: payload });
  }
  // No backend configured yet — log the exact payload shape for integration.
  console.info("[orders] mock submission", JSON.stringify(payload));
  const suffix = payload.idempotencyKey.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase();
  return { orderReference: `ORD-${suffix}`, accepted: true };
}
