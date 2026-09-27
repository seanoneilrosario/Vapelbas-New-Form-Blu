import {
  PaymentConfigError,
  PaymentProviderError,
  type CreatePaymentInput,
  type CreatePaymentResult,
  type PaymentStatusResult,
} from "./payment-types";

/**
 * Server-only PayPal service (Orders v2).
 *
 *   PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET,
 *   PAYPAL_ENVIRONMENT = sandbox | live,
 *   PAYPAL_API_BASE_URL (optional override)
 *
 * The client secret is never sent to the browser; the browser only receives
 * the PayPal order id and approval link.
 */

type PaypalConfig = { clientId: string; clientSecret: string; baseUrl: string };

function readConfig(): PaypalConfig {
  const clientId = process.env["PAYPAL_CLIENT_ID"];
  const clientSecret = process.env["PAYPAL_CLIENT_SECRET"];
  if (!clientId || !clientSecret) throw new PaymentConfigError("PayPal is not configured");
  const env = process.env["PAYPAL_ENVIRONMENT"] ?? "sandbox";
  const baseUrl =
    process.env["PAYPAL_API_BASE_URL"] ??
    (env === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
  return { clientId, clientSecret, baseUrl };
}

export function paypalConfigured(): boolean {
  return Boolean(process.env["PAYPAL_CLIENT_ID"] && process.env["PAYPAL_CLIENT_SECRET"]);
}

async function accessToken(cfg: PaypalConfig): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      authorization: `Basic ${btoa(`${cfg.clientId}:${cfg.clientSecret}`)}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    console.error(`[paypal] token ${res.status}`);
    throw new PaymentProviderError("Could not authenticate with PayPal");
  }
  return ((await res.json()) as { access_token: string }).access_token;
}

function mapStatus(status?: string): CreatePaymentResult["status"] {
  switch (status) {
    case "COMPLETED":
      return "successful";
    case "APPROVED":
    case "SAVED":
      return "processing";
    case "VOIDED":
      return "cancelled";
    case "PAYER_ACTION_REQUIRED":
    case "CREATED":
      return "pending";
    default:
      return "failed";
  }
}

export const paypalService = {
  async createOrder(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const cfg = readConfig();
    const token = await accessToken(cfg);
    const res = await fetch(`${cfg.baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "PayPal-Request-Id": input.idempotencyKey,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: input.reference,
            amount: { currency_code: input.currency, value: input.amount.toFixed(2) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              return_url: input.returnUrl,
              cancel_url: input.cancelUrl,
              user_action: "PAY_NOW",
            },
          },
        },
      }),
    });
    if (!res.ok) {
      console.error(`[paypal] create order ${res.status} ${await res.text().catch(() => "")}`);
      throw new PaymentProviderError("PayPal could not start this payment");
    }
    const data = (await res.json()) as {
      id: string;
      status?: string;
      links?: Array<{ rel: string; href: string }>;
    };
    const approve = data.links?.find((l) => l.rel === "payer-action" || l.rel === "approve");
    return {
      provider: "paypal",
      paymentId: data.id,
      status: mapStatus(data.status),
      ...(approve ? { redirectUrl: approve.href } : {}),
    };
  },

  async captureOrder(orderId: string): Promise<PaymentStatusResult> {
    const cfg = readConfig();
    const token = await accessToken(cfg);
    const res = await fetch(
      `${cfg.baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" } },
    );
    if (!res.ok) {
      console.error(`[paypal] capture ${res.status} ${await res.text().catch(() => "")}`);
      throw new PaymentProviderError("PayPal could not complete this payment");
    }
    const data = (await res.json()) as { id: string; status?: string };
    return {
      provider: "paypal",
      paymentId: data.id,
      status: mapStatus(data.status),
      orderReference: data.id,
    };
  },

  async getOrder(orderId: string): Promise<PaymentStatusResult> {
    const cfg = readConfig();
    const token = await accessToken(cfg);
    const res = await fetch(`${cfg.baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      console.error(`[paypal] get order ${res.status}`);
      throw new PaymentProviderError("Could not confirm the PayPal payment");
    }
    const data = (await res.json()) as { id: string; status?: string };
    return { provider: "paypal", paymentId: data.id, status: mapStatus(data.status) };
  },
};
