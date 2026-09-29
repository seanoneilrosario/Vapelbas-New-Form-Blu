import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

import { getOrderForm } from "@/lib/order.functions";
import { OrderFormView } from "@/components/order/OrderFormView";

export const Route = createFileRoute("/")({
  loader: async () => {
    const form = await getOrderForm({
      data: { slug: "pharmacy-a" },
    });

    if (!form) {
      throw notFound();
    }

    return { form };
  },

  head: ({ loaderData }) => {
    const name = loaderData?.form.name ?? "Order form";
    const title = `Vapelabs — Pharmacy Order Form`;
    const description = `Place a wholesale pharmacy order on the Vapelabs pharmacy order form.`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [
        {
          rel: "icon",
          href: "https://cdn.shopify.com/s/files/1/0633/9359/5565/files/icon_coloured.jpg?v=1701559443",
          type: "image/x-icon",
        },
      ],
    };
  },

  notFoundComponent: FormNotFound,
  component: OrderPage,
});

function FormNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl">Order form unavailable</h1>

      <p className="mt-2 text-sm text-muted-foreground">
        This order form doesn't exist or is no longer active. Please check the
        link you were given.
      </p>

      <Link
        to="/"
        className="mt-6 inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        View available forms
      </Link>
    </div>
  );
}

function OrderPage() {
  const { form } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div className="flex items-center gap-4">
            {/* Pharmacy World logo */}
            <img
              src="https://cdn.shopify.com/s/files/1/0633/9359/5565/files/WhatsApp_Image_2026-09-29_at_8.26.43_AM-removebg-preview.png?v=1790650846"
              alt="Pharmacy World Australia"
              className="h-14 w-auto object-contain sm:h-16"
            />

            <div className="border-l pl-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Pharmacy order form
              </p>

              <img
                src="https://cdn.shopify.com/s/files/1/0633/9359/5565/files/horizontal_coloured.png?v=1701409070"
                alt="Pharmacy World Australia"
                className="h-10 w-auto object-contain sm:h-12"
              />
            </div>
          </div>

          <p className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs text-secondary-foreground">
            <ShieldCheck className="size-3.5" />
            Account pricing in {form.currency}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <OrderFormView form={form} />
      </main>
    </div>
  );
}