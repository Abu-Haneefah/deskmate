import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { ProductDetailClient } from "@/features/catalog/components/ProductDetailClient";
import { CATALOG_PRODUCTS } from "@/lib/catalog";

export async function generateStaticParams() {
  return CATALOG_PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = CATALOG_PRODUCTS.find((p) => p.slug === slug);
  if (!product) return { title: "Product not found" };

  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} · Deskmate`,
      description: product.shortDescription,
      ...(product.image ? { images: [{ url: product.image, alt: product.name }] } : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = CATALOG_PRODUCTS.find((p) => p.slug === slug);
  if (!product) notFound();

  const defaultOption = product.options[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    ...(product.image ? { image: product.image } : {}),
    brand: { "@type": "Brand", name: product.brand },
    sku: defaultOption?.sku,
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: defaultOption?.price ?? 0,
      availability:
        (defaultOption?.stockQuantity ?? 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-graphite">
      <StorefrontHeader />
      <main className="flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ProductDetailClient product={product} />
      </main>
      <StorefrontFooter />
    </div>
  );
}
