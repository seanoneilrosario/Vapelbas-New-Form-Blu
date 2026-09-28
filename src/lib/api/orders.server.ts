import type { OrderPayload } from "./types";

type BackendOrderResponse = {
  success?: boolean;
  orderReference?: string;
  reference?: string;
  message?: string;
};

export async function sendConfirmedOrder(order: OrderPayload) {
  const url = process.env["BACKEND_API_URL"]?.trim();

  if (!url) {
    throw new Error("BACKEND_API_URL is not configured.");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(order),
    cache: "no-store",
  });

  const text = await response.text();

  let body: BackendOrderResponse = {};

  if (text) {
    try {
      body = JSON.parse(text) as BackendOrderResponse;
    } catch {
      if (!response.ok) {
        throw new Error(
          `Backend webhook returned HTTP ${response.status}.`,
        );
      }

      return {
        orderReference: undefined,
      };
    }
  }

  if (!response.ok) {
    console.error("[backend] webhook failed", {
      status: response.status,
      body,
    });

    throw new Error(
      body.message ||
        `Backend webhook returned HTTP ${response.status}.`,
    );
  }

  return {
    orderReference:
      body.orderReference ??
      body.reference ??
      undefined,
  };
}