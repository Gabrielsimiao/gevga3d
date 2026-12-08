import { PageId } from "../types";

export type AppRoute = { area: "site" } | { area: "sistema"; page: PageId };

const PAGE_TO_SLUG = {
  dashboard: "dashboard",
  "financeiro-visao-geral": "financeiro-visao-geral",
  "financeiro-entradas": "financeiro-entradas",
  "financeiro-saidas": "financeiro-saidas",
  calculadora: "calculadora",
  materiais: "materiais",
  produtos: "produtos",
  pedidos: "pedidos",
  relatorios: "relatorios",
  configuracoes: "configuracoes",
} as const;

const SLUG_TO_PAGE: Record<string, PageId> = Object.entries(PAGE_TO_SLUG).reduce(
  (acc, [page, slug]) => {
    acc[slug] = page as PageId;
    return acc;
  },
  {} as Record<string, PageId>,
);

export function getPathForPage(page: PageId): `/sistema-${(typeof PAGE_TO_SLUG)[PageId]}` {
  return `/sistema-${PAGE_TO_SLUG[page]}`;
}

export function parsePathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";

  if (clean === "/") {
    return { area: "site" };
  }

  if (clean === "/sistema") {
    return { area: "sistema", page: "dashboard" };
  }

  if (clean.startsWith("/sistema-")) {
    const slug = clean.slice("/sistema-".length);
    const matched = SLUG_TO_PAGE[slug];
    if (matched) {
      return { area: "sistema", page: matched };
    }
    return { area: "sistema", page: "dashboard" };
  }

  // Fallback for unknown paths on public site
  return { area: "site" };
}
