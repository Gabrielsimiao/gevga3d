import { createFileRoute } from "@tanstack/react-router";
import { SystemScreen } from "@/features/gevga/workspace";
export const Route = createFileRoute("/_authenticated/sistema-configuracoes")({
  head: () => ({
    meta: [
      { title: "GEVGA 3D — Configurações" },
      { name: "description", content: "Configurações do estúdio de impressão GEVGA 3D." },
      { property: "og:title", content: "GEVGA 3D — Configurações" },
      { property: "og:description", content: "Configurações do estúdio de impressão GEVGA 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Screen,
});
function Screen() {
  return <SystemScreen page="configuracoes" />;
}
