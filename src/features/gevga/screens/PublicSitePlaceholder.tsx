import React from "react";
import { ProductItem, SiteTheme } from "../types";
import { PublicStorefront } from "../components/site/PublicStorefront";

interface PublicSitePlaceholderProps {
  brandName: string;
  siteTheme: SiteTheme;
  products: ProductItem[];
}

export function PublicSitePlaceholder({
  brandName,
  siteTheme,
  products,
}: PublicSitePlaceholderProps) {
  return <PublicStorefront brandName={brandName} theme={siteTheme} products={products} />;
}
