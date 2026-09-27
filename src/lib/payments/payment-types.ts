import type { PaymentMethod, PaymentStatus } from "../api/types";

export type CreatePaymentInput = {
  amount: number;
  currency: string;
  reference: string;
  idempotencyKey: string;
  customerEmail: string;
  customerName: string;
  returnUrl: string;
  cancelUrl: string;
};

export type CreatePaymentResult = {
  provider: PaymentMethod;
  /** Provider-side identifier (eWAY AccessCode / PayPal order id). */
  paymentId: string;
  status: PaymentStatus;
  /** Where to send the customer to complete payment, when applicable. */
  redirectUrl?: string;
  /** Non-secret data the browser needs to continue the flow. */
  clientData?: Record<string, string>;
};

export type PaymentStatusResult = {
  provider: PaymentMethod;
  paymentId: string;
  status: PaymentStatus;
  orderReference?: string;
  message?: string;
};

export interface PaymentService {
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  getPaymentStatus(paymentId: string): Promise<PaymentStatusResult>;
}

export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}

export class PaymentProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentProviderError";
  }
}
