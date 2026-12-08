import { createFileRoute } from "@tanstack/react-router";
import { SystemScreen } from "@/features/gevga/workspace";
export const Route = createFileRoute("/_authenticated/sistema-financeiro-saidas")({
  head: () => ({
    meta: [
      { title: "GEVGA 3D — Saídas" },
      { name: "description", content: "Saídas do estúdio de impressão GEVGA 3D." },
      { property: "og:title", content: "GEVGA 3D — Saídas" },
      { property: "og:description", content: "Saídas do estúdio de impressão GEVGA 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Screen,
});
function Screen() {
  return <SystemScreen page="financeiro-saidas" />;
}
