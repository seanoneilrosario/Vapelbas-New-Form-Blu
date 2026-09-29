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
        "productId": "blu-device",
        "variantId": "blu-device-variant",
        "sku": "46000062169261",
        "name": "BLU DEVICE",
        "description": "BLU Device",
        "nicotineStrength": null,
        "schedule": null,
        "barcode": "9327329017337",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 21.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/blu_device.png?v=1778576698"
      },
      {
        "productId": "blu-tobacco-pods-18-5",
        "variantId": "blu-tobacco-pods-18-5-variant",
        "sku": "46000062398637",
        "name": "BLU TOBACCO PODS (2 X 2ML)",
        "description": "2 x 2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017313",
        "consumerUnitsPerUom": 6,
        "price": 50.40,
        "rrpIncGst": 20.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/goldtobPodpack_18.5.png?v=1778576700"
      },
      {
        "productId": "blu-mint-pods-18-5",
        "variantId": "blu-mint-pods-18-5-variant",
        "sku": "46000062693549",
        "name": "BLU MINT PODS (2 X 2ML)",
        "description": "2 x 2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017238",
        "consumerUnitsPerUom": 6,
        "price": 50.40,
        "rrpIncGst": 20.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/Mintpodpack_18.5.png?v=1778576702"
      },
      {
        "productId": "blu-mint-pods-26-5",
        "variantId": "blu-mint-pods-26-5-variant",
        "sku": "46000062726317",
        "name": "BLU MINT PODS (2 X 2ML)",
        "description": "2 x 2ml",
        "nicotineStrength": "26.5mg/ml",
        "schedule": "S4",
        "barcode": "9327329017252",
        "consumerUnitsPerUom": 6,
        "price": 50.40,
        "rrpIncGst": 20.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/Mintpodpack_26.5.png?v=1778576702"
      },
      {
        "productId": "blu-menthol-pods-18-5",
        "variantId": "blu-menthol-pods-18-5-variant",
        "sku": "46000062955693",
        "name": "BLU MENTHOL PODS (2 X 2ML)",
        "description": "2 x 2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017276",
        "consumerUnitsPerUom": 6,
        "price": 50.40,
        "rrpIncGst": 20.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/mentholpodpack_18.5.png?v=1778576703"
      },
      {
        "productId": "blu-menthol-pods-26-5",
        "variantId": "blu-menthol-pods-26-5-variant",
        "sku": "46000062988461",
        "name": "BLU MENTHOL PODS (2 X 2ML)",
        "description": "2 x 2ml",
        "nicotineStrength": "26.5mg/ml",
        "schedule": "S4",
        "barcode": "9327329017290",
        "consumerUnitsPerUom": 6,
        "price": 50.40,
        "rrpIncGst": 20.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/menthol_podpack26.5.jpg?v=1778576705"
      },
      {
        "productId": "blu-starter-kit-mint-18-5",
        "variantId": "blu-starter-kit-mint-18-5-variant",
        "sku": "46000063250605",
        "name": "BLU DEVICE STARTER KIT MINT (2ML)",
        "description": "2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017245",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 19.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/starter_mint18.5.png?v=1778576705"
      },
      {
        "productId": "blu-starter-kit-mint-26-5",
        "variantId": "blu-starter-kit-mint-26-5-variant",
        "sku": "46000063283373",
        "name": "BLU DEVICE STARTER KIT MINT (2ML)",
        "description": "2ml",
        "nicotineStrength": "26.5mg/ml",
        "schedule": "S4",
        "barcode": "9327329017269",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 19.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/starter_mint18.5.png?v=1778576705"
      },
      {
        "productId": "blu-starter-kit-menthol-18-5",
        "variantId": "blu-starter-kit-menthol-18-5-variant",
        "sku": "46000063479981",
        "name": "BLU DEVICE STARTER KIT MENTHOL (2ML)",
        "description": "2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017283",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 19.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/starter_menthol18.5.png?v=1778576707"
      },
      {
        "productId": "blu-starter-kit-menthol-26-5",
        "variantId": "blu-starter-kit-menthol-26-5-variant",
        "sku": "46000063512749",
        "name": "BLU DEVICE STARTER KIT MENTHOL (2ML)",
        "description": "2ml",
        "nicotineStrength": "26.5mg/ml",
        "schedule": "S4",
        "barcode": "9327329017306",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 19.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/starter_menthol26.5.png?v=1778576707"
      },
      {
        "productId": "blu-starter-kit-tobacco-18-5",
        "variantId": "blu-starter-kit-tobacco-18-5-variant",
        "sku": "46000063545517",
        "name": "BLU DEVICE STARTER KIT TOBACCO (2ML)",
        "description": "2ml",
        "nicotineStrength": "18.5mg/ml",
        "schedule": "S3",
        "barcode": "9327329017320",
        "consumerUnitsPerUom": 6,
        "price": 48.00,
        "rrpIncGst": 19.99,
        "imageUrl": "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/starter_goldtob18.5.png?v=1778576709"
      }
    ]
  }
];
