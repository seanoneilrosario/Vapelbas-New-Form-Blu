import type { OrderFormConfig } from "./types";

/**
 * Development-only fixtures. Delete this file once BACKEND_API_URL is set —
 * `src/lib/api/client.server.ts` prefers the real backend whenever it is
 * configured and only falls back to these when it is not.
 */
export const MOCK_FORMS: OrderFormConfig[] = [
  {
    id: "pharmacy-a",
    name: "Pharmacy A",
    slug: "pharmacy-a",
    active: true,
    currency: "AUD",
    products: [
      {
        productId: "1001",
        variantId: "2001",
        sku: "SKU-001",
        name: "Amoxicillin 500mg Capsules",
        description: "Box of 20 capsules. Broad-spectrum antibiotic.",
        price: 10,
      },
      {
        productId: "1002",
        variantId: "2002",
        sku: "SKU-002",
        name: "Paracetamol 500mg Tablets",
        description: "Box of 100 tablets. Analgesic and antipyretic.",
        price: 15,
      },
      {
        productId: "1003",
        variantId: "2003",
        sku: "SKU-003",
        name: "Salbutamol Inhaler 100mcg",
        description: "200 dose metered inhaler. Short-acting bronchodilator.",
        price: 20,
      },
    ],
  },
  {
    id: "pharmacy-b",
    name: "Pharmacy B",
    slug: "pharmacy-b",
    active: true,
    currency: "AUD",
    products: [
      {
        productId: "1001",
        variantId: "2001",
        sku: "SKU-001",
        name: "Amoxicillin 500mg Capsules",
        description: "Box of 20 capsules. Broad-spectrum antibiotic.",
        price: 8,
      },
      {
        productId: "1002",
        variantId: "2002",
        sku: "SKU-002",
        name: "Paracetamol 500mg Tablets",
        description: "Box of 100 tablets. Analgesic and antipyretic.",
        price: 12,
      },
      {
        productId: "1003",
        variantId: "2003",
        sku: "SKU-003",
        name: "Salbutamol Inhaler 100mcg",
        description: "200 dose metered inhaler. Short-acting bronchodilator.",
        price: 17,
      },
    ],
  },
  {
    id: "wholesale",
    name: "Wholesale",
    slug: "wholesale",
    active: true,
    currency: "AUD",
    products: [
      {
        productId: "1001",
        variantId: "2001",
        sku: "SKU-001",
        name: "Amoxicillin 500mg Capsules",
        description: "Box of 20 capsules. Broad-spectrum antibiotic.",
        price: 7,
      },
      {
        productId: "1002",
        variantId: "2002",
        sku: "SKU-002",
        name: "Paracetamol 500mg Tablets",
        description: "Box of 100 tablets. Analgesic and antipyretic.",
        price: 11,
      },
      {
        productId: "1003",
        variantId: "2003",
        sku: "SKU-003",
        name: "Salbutamol Inhaler 100mcg",
        description: "200 dose metered inhaler. Short-acting bronchodilator.",
        price: 15,
      },
      {
        productId: "1004",
        variantId: "2004",
        sku: "SKU-004",
        name: "Nitrile Examination Gloves",
        description: "Carton of 1000, powder free, size M.",
        price: 42.5,
      },
    ],
  },
  {
    id: "special-pricing",
    name: "Special Pricing",
    slug: "special-pricing",
    active: true,
    currency: "AUD",
    products: [
      {
        productId: "1002",
        variantId: "2002",
        sku: "SKU-002",
        name: "Paracetamol 500mg Tablets",
        description: "Box of 100 tablets. Analgesic and antipyretic.",
        price: 9.5,
      },
      {
        productId: "1004",
        variantId: "2004",
        sku: "SKU-004",
        name: "Nitrile Examination Gloves",
        description: "Carton of 1000, powder free, size M.",
        price: 38,
      },
    ],
  },
];
