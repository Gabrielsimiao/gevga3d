import { createFileRoute } from "@tanstack/react-router";
import { SystemScreen } from "@/features/gevga/workspace";
export const Route = createFileRoute("/_authenticated/sistema-dashboard")({
  head: () => ({
    meta: [
      { title: "GEVGA 3D — Dashboard" },
      { name: "description", content: "Dashboard do estúdio de impressão GEVGA 3D." },
      { property: "og:title", content: "GEVGA 3D — Dashboard" },
      { property: "og:description", content: "Dashboard do estúdio de impressão GEVGA 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Screen,
});
function Screen() {
  return <SystemScreen page="dashboard" />;
}
