import type { OrderFormConfig } from "./types";
import { backendConfigured, backendFetch } from "./client.server";
import { MOCK_FORMS } from "./mock-data";

/**
 * Authoritative source of form configuration and pricing.
 * Swap in your backend by setting BACKEND_API_URL; the mock path is then unused.
 */

export async function listForms(): Promise<OrderFormConfig[]> {
  if (backendConfigured()) {
    return backendFetch<OrderFormConfig[]>("/order-forms");
  }
  return MOCK_FORMS.filter((f) => f.active);
}

export async function getFormBySlug(slug: string): Promise<OrderFormConfig | null> {
  if (backendConfigured()) {
    try {
      return await backendFetch<OrderFormConfig>(`/order-forms/${encodeURIComponent(slug)}`);
    } catch {
      return null;
    }
  }
  return MOCK_FORMS.find((f) => f.slug === slug && f.active) ?? null;
}
