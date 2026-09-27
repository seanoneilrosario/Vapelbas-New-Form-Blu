import {
  PaymentConfigError,
  PaymentProviderError,
  type CreatePaymentInput,
  type CreatePaymentResult,
  type PaymentService,
  type PaymentStatusResult,
} from "./payment-types";

/**
 * Server-only eWAY service. Credentials are read inside each call so they are
 * never bundled and never reach the browser.
 *
 *   EWAY_API_KEY, EWAY_PASSWORD, EWAY_ENDPOINT, EWAY_API_VERSION
 *
 * Uses the Responsive Shared Page flow (CreateAccessCodeShared) — the customer
 * enters card details on eWAY, so no card data ever touches this app.
 */

type EwayConfig = {
  apiKey: string;
  password: string;
  endpoint: string;
  apiVersion: string;
};

function readConfig(): EwayConfig {
  const apiKey = process.env["EWAY_API_KEY"]?.trim();
  const password = process.env["EWAY_PASSWORD"]?.trim();
  const endpoint = process.env["EWAY_ENDPOINT"]?.trim();
  const apiVersion = "47";

  console.log("[eway] config check:", {
    hasApiKey: Boolean(apiKey),
    apiKeyLength: apiKey?.length ?? 0,
    hasPassword: Boolean(password),
    passwordLength: password?.length ?? 0,
    endpoint,
    apiVersion,
  });

  if (!apiKey || !password || !endpoint) {
    throw new PaymentConfigError("eWAY is not configured");
  }

  return {
    apiKey,
    password,
    endpoint,
    apiVersion,
  };
}

export function ewayConfigured(): boolean {
  return Boolean(
    process.env["EWAY_API_KEY"] && process.env["EWAY_PASSWORD"] && process.env["EWAY_ENDPOINT"],
  );
}

async function ewayRequest<T>(
  cfg: EwayConfig,
  path: string,
  body: unknown,
): Promise<T> {
  const authorization = `Basic ${Buffer.from(
    `${cfg.apiKey}:${cfg.password}`,
  ).toString("base64")}`;

  const res = await fetch(
    `${cfg.endpoint.replace(/\/$/, "")}${path}`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-EWAY-APIVERSION": "47",
        Authorization: authorization,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );

  const text = await res.text();

  console.error("[eway] HTTP status:", res.status);
  console.error("[eway] response body:", text);

  if (!res.ok) {
    throw new PaymentProviderError("eWAY request failed");
  }

  return (text ? JSON.parse(text) : {}) as T;
}

export const ewayService: PaymentService = {
  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const cfg = readConfig();
    const [firstName, ...rest] = input.customerName.split(" ");
    const payload = {
      Customer: {
        FirstName: firstName ?? "",
        LastName: rest.join(" "),
        Email: input.customerEmail,
      },

      Payment: {
        TotalAmount: Math.round(input.amount * 100),
        CurrencyCode: input.currency,
        InvoiceReference: input.reference,
      },

      RedirectUrl: input.returnUrl,
      CancelUrl: input.cancelUrl,

      Method: "ProcessPayment",
      TransactionType: "Purchase",
    };

    const data = await ewayRequest<{
      AccessCode?: string;
      SharedPaymentUrl?: string;
      Errors?: string | null;
      Customer?: unknown;
      Payment?: unknown;
    }>(cfg, "/AccessCodesShared", payload);

    if (!data.AccessCode || data.Errors) {
      console.error("[eway] create payment errors", data.Errors);
      throw new PaymentProviderError("eWAY could not start this payment");
    }

    return {
      provider: "eway",
      paymentId: data.AccessCode,
      status: "pending",
      ...(data.SharedPaymentUrl ? { redirectUrl: data.SharedPaymentUrl } : {}),
    };
  },

  async getPaymentStatus(paymentId: string): Promise<PaymentStatusResult> {
    const cfg = readConfig();
    const auth = btoa(`${cfg.apiKey}:${cfg.password}`);
    const res = await fetch(
      `${cfg.endpoint.replace(/\/$/, "")}/AccessCode/${encodeURIComponent(paymentId)}`,
      { headers: { authorization: `Basic ${auth}`, "x-eway-version": cfg.apiVersion } },
    );
    if (!res.ok) {
      console.error(`[eway] status ${res.status}`);
      throw new PaymentProviderError("Could not confirm the eWAY payment");
    }
    const data = (await res.json()) as {
      TransactionStatus?: boolean;
      TransactionID?: number;
      ResponseMessage?: string;
    };

    return {
      provider: "eway",
      paymentId,
      status: data.TransactionStatus ? "successful" : "failed",
      ...(data.TransactionID ? { orderReference: String(data.TransactionID) } : {}),
    };
  },
};
