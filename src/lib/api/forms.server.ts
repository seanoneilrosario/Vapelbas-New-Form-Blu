import type { OrderFormConfig } from "./types";
import { MOCK_FORMS } from "./mock-data";

export async function listForms(): Promise<OrderFormConfig[]> {
  return MOCK_FORMS.filter((f) => f.active);
}

export async function getFormBySlug(
  slug: string,
): Promise<OrderFormConfig | null> {
  return (
    MOCK_FORMS.find(
      (f) => f.slug === slug && f.active,
    ) ?? null
  );
}