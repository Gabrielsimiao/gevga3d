import { createFileRoute } from "@tanstack/react-router";
import { SystemScreen } from "@/features/gevga/workspace";
export const Route = createFileRoute("/_authenticated/sistema-financeiro-visao-geral")({
  head: () => ({
    meta: [
      { title: "GEVGA 3D — Visão geral financeira" },
      { name: "description", content: "Visão geral financeira do estúdio de impressão GEVGA 3D." },
      { property: "og:title", content: "GEVGA 3D — Visão geral financeira" },
      {
        property: "og:description",
        content: "Visão geral financeira do estúdio de impressão GEVGA 3D.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Screen,
});
function Screen() {
  return <SystemScreen page="financeiro-visao-geral" />;
}
