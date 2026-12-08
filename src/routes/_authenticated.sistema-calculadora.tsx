import { createFileRoute } from "@tanstack/react-router";
import { SystemScreen } from "@/features/gevga/workspace";
export const Route = createFileRoute("/_authenticated/sistema-calculadora")({
  head: () => ({
    meta: [
      { title: "GEVGA 3D — Calculadora 3D" },
      { name: "description", content: "Calculadora 3D do estúdio de impressão GEVGA 3D." },
      { property: "og:title", content: "GEVGA 3D — Calculadora 3D" },
      { property: "og:description", content: "Calculadora 3D do estúdio de impressão GEVGA 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Screen,
});
function Screen() {
  return <SystemScreen page="calculadora" />;
}
