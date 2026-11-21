import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpenText,
  CircleCheck,
  Leaf,
  Sprout,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import harvestImage from "@/assets/tuli-nature-harvest.jpg";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { naturePillars } from "@/lib/store-content";
import { publicStoreQueryOptions } from "@/lib/store-query";
import { createUpiPaymentUri, formatRupees, isValidUpiId } from "@/lib/upi";
import type { PublicStoreProduct } from "@/lib/store.functions";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicStoreQueryOptions),
  head: () => ({
    meta: [
      { title: "Tuli Nature | Healthy Nature, Healthy People" },
      {
        name: "description",
        content: "Explore Tuli Nature's sustainable living, conservation, farming, education and farm experiences.",
      },
      { property: "og:title", content: "Tuli Nature | Healthy Nature, Healthy People" },
      {
        property: "og:description",
        content: "Explore Tuli Nature's sustainable living, conservation, farming, education and farm experiences.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Storefront,
});

function Storefront() {
  const { data: store } = useSuspenseQuery(publicStoreQueryOptions);
  const [selectedProduct, setSelectedProduct] = useState<PublicStoreProduct | null>(null);
  const upiId = store.settings.upi_id?.trim() ?? "";
  const paymentUri =
    selectedProduct && isValidUpiId(upiId)
      ? createUpiPaymentUri({
          upiId,
          payeeName: store.settings.store_name,
          amountPaise: selectedProduct.price_paise,
          note: selectedProduct.name,
        })
      : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="relative z-10 border-b border-border/70 bg-background/95">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="Tuli Nature home">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-leaf/10 text-leaf">
              <Sprout className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-tight text-primary">
                Tuli Nature
              </span>
              <span className="hidden text-[11px] text-muted-foreground sm:block">
                Origination by Nature
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Main navigation">
            <a
              href="#framework"
              className="hidden text-sm font-medium text-foreground/80 transition-colors hover:text-primary sm:inline-flex"
            >
              Our framework
            </a>
            <a
              href="#shop"
              className="text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
            >
              Shop
            </a>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link to="/admin">
                <Leaf />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="relative isolate min-h-[500px] overflow-hidden border-b border-border md:min-h-[570px]">
        <img
          src={harvestImage}
          alt="Fresh farm vegetables, grains and herbal tea beside a green hillside farm"
          className="absolute inset-0 size-full object-cover object-center"
        />
        <div className="hero-wash absolute inset-0" />
        <div className="relative mx-auto flex min-h-[500px] max-w-7xl items-center px-4 py-14 sm:px-8 md:min-h-[570px]">
          <div className="max-w-2xl">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-primary">
              <span className="h-px w-9 bg-primary" />
              Healthy Nature · Healthy People
            </div>
            <h1 className="max-w-xl text-5xl font-semibold leading-[1.04] text-primary sm:text-6xl">
              Tuli Nature
            </h1>
            <p className="mt-5 max-w-xl font-display text-2xl leading-snug text-foreground sm:text-3xl">
              A greener way to live, learn and grow together.
            </p>
            <p className="mt-4 max-w-lg text-base leading-7 text-foreground/80 sm:text-lg">
              Rooted in nature, connected through good food, thriving farms and shared experiences.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2">
                <a href="#shop">
                  Visit the shop <ArrowDownRight />
                </a>
              </Button>
              <a
                href="#framework"
                className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-primary"
              >
                The nature action framework <ArrowUpRight className="size-4" />
              </a>
            </div>
          </div>
        </div>
        <div className="absolute bottom-5 right-5 hidden items-center gap-2 rounded-md border border-border/70 bg-background/85 px-3 py-2 text-xs font-medium text-foreground shadow-sm lg:flex">
          <CircleCheck className="size-4 text-leaf" />
          A sustainable future
        </div>
      </section>

      <section id="framework" className="scroll-mt-8 border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                One connected approach
              </p>
              <h2 className="mt-2 max-w-2xl text-3xl font-semibold text-foreground sm:text-4xl">
                The Nature Action Framework
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Five paths, working together, for a healthier relationship between people and the natural world.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {naturePillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.category}
                  className="pillar-card flex min-h-64 flex-col border p-4 sm:p-5"
                  data-tone={pillar.tone}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-card text-primary ring-1 ring-border">
                      <Icon className="size-5" />
                    </span>
                    <span className="font-display text-3xl font-semibold text-foreground/70">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-semibold leading-tight text-foreground">
                    {pillar.category}
                  </h3>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    {pillar.tagline}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-border/70 pt-4 text-sm leading-5 text-foreground/85">
                    {pillar.examples.map((example) => (
                      <li key={example} className="flex items-start gap-2">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                        {example}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-muted/55">
        <div className="mx-auto grid max-w-7xl gap-7 px-4 py-12 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center md:py-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-water">
              Our integrated impact
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-foreground sm:text-4xl">
              Healthy systems, thriving communities.
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { title: "Healthy food & people", tone: "leaf" },
              { title: "Clean environment & biodiversity", tone: "water" },
              { title: "Thriving farms & farmers", tone: "soil" },
              { title: "Educated communities", tone: "bloom" },
              { title: "Sustainable living & tourism", tone: "harvest" },
            ].map((item) => (
              <div
                key={item.title}
                className="flex min-h-28 flex-col justify-between border-l-2 border-primary/40 bg-card px-3 py-3"
                data-tone={item.tone}
              >
                <Leaf className="size-5 text-primary" />
                <p className="text-sm font-semibold leading-5 text-foreground">{item.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="shop" className="scroll-mt-8 bg-background">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-soil">
                From the land, with care
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-foreground sm:text-4xl">
                The Tuli Nature shop
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-muted-foreground sm:text-base">
              A thoughtful collection of nature-led goods and experiences.
            </p>
          </div>

          {store.products.length === 0 ? (
            <div className="flex flex-col items-start gap-5 border-y border-border py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-harvest/20 text-soil">
                  <Sprout className="size-6" />
                </span>
                <div>
                  <h3 className="text-2xl font-semibold text-foreground">The first harvest is on its way.</h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                    The shop will grow with each product and experience added by Tuli Nature.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="shrink-0 gap-2">
                <Link to="/admin">
                  <BookOpenText />
                  Store admin
                </Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {store.products.map((product) => {
                const category = naturePillars.find((pillar) => pillar.category === product.category);
                const ProductIcon = category?.icon ?? Leaf;
                return (
                  <article key={product.id} className="overflow-hidden border border-border bg-card">
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={product.image_url || harvestImage}
                        alt={product.image_url ? product.name : `${product.category} from Tuli Nature`}
                        className="size-full object-cover transition-transform duration-500 hover:scale-[1.025]"
                      />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 border border-border/70 bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground">
                        <ProductIcon className="size-3.5 text-primary" />
                        {product.category}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-xl font-semibold text-foreground">{product.name}</h3>
                        <span className="font-semibold text-primary">
                          {formatRupees(product.price_paise)}
                        </span>
                      </div>
                      {product.description ? (
                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                          {product.description}
                        </p>
                      ) : null}
                      <Button
                        type="button"
                        className="mt-5 w-full gap-2"
                        onClick={() => setSelectedProduct(product)}
                      >
                        Create UPI payment QR <ArrowUpRight />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <footer className="border-t border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-display text-2xl font-semibold">Together for a greener tomorrow.</p>
            <p className="mt-1 text-sm text-primary-foreground/75">Tuli Nature · Conservation and activity</p>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium">
            <a href="#framework" className="transition-opacity hover:opacity-75">Framework</a>
            <a href="#shop" className="transition-opacity hover:opacity-75">Shop</a>
            <Link to="/admin" className="transition-opacity hover:opacity-75">Admin</Link>
          </div>
        </div>
      </footer>

      <Dialog open={selectedProduct !== null} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md border-border p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Pay with UPI</DialogTitle>
            <DialogDescription>
              {selectedProduct ? `${selectedProduct.name} · ${formatRupees(selectedProduct.price_paise)}` : ""}
            </DialogDescription>
          </DialogHeader>
          {selectedProduct && paymentUri ? (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="border border-border bg-background p-3">
                <QRCodeSVG
                  value={paymentUri}
                  size={216}
                  level="M"
                  includeMargin
                  aria-label={`UPI payment QR for ${selectedProduct.name}`}
                />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-foreground">{upiId}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatRupees(selectedProduct.price_paise)}</p>
              </div>
              <Button asChild className="w-full gap-2">
                <a href={paymentUri}>Open a UPI app <ArrowUpRight /></a>
              </Button>
            </div>
          ) : (
            <div className="border border-dashed border-border px-4 py-6 text-center">
              <p className="font-semibold text-foreground">UPI payments are not set up yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add a valid UPI ID in the store admin to create payment QR codes.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link to="/admin">Open store admin</Link>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
