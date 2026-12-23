
/**
 * Shared domain types. These mirror the contract expected from the
 * customer's own backend API (which in turn talks to Shopify).
 */

export type StarterBundleType =
  | "pharmacist-only"
  | "prescription-only";

export type OrderFormProduct = {
  productId: string;
  variantId?: string;
  sku: string;
  name: string;
  description?: string;
  price: number;
  nicotineStrength?: string | null;
  schedule?: "S3" | "S4" | null;
  barcode?: string;
  rrpIncGst?: number;
  imageUrl?: string;
  consumerUnitsPerUom: number;
  costPriceExGst?: number;
};

export type OrderFormConfig = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  currency?: string;
  products: OrderFormProduct[];
};

export type OrderItem = {
  productId: string;
  variantId?: string;
  sku: string;
  productName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type OrderPayload = {
  orderDate: string;
  formId: string;

  isStarterBundle?: boolean;
  starterBundleType?: StarterBundleType;

  pharmacistFullName: string;
  pharmacyName: string;
  orderedBefore: "Yes" | "No";
  aphraNumber: string;
  abn: string;

  shippingAddress: {
    address1: string;
    city: string;
    province: string;
    zip: string;
    country: string;
  };

  email: string;
  signature: string;

  items: OrderItem[];

  subtotal: number;
  total: number;
  currency: string;
  idempotencyKey: string;
  gst: number;
};

export type PaymentMethod = "eway" | "paypal";

export type PaymentStatus =
  | "pending"
  | "processing"
  | "successful"
  | "failed"
  | "cancelled"
  | "expired";

/** Public-safe view of a form config (no internal SKUs leaked to the browser). */
export type PublicOrderForm = {
  id: string;
  name: string;
  slug: string;
  currency: string;
  products: Array<Omit<OrderFormProduct, "sku">>;
};
