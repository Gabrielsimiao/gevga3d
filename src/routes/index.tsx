import { createFileRoute } from "@tanstack/react-router";
import { StorefrontScreen } from "@/features/gevga/workspace";
import { storefrontQuery } from '@/features/gevga/queries';
import defaultArtwork from '@/assets/theme_default_studio_1796614479488.jpg.asset.json';
export const Route = createFileRoute("/")({
  loader:({context})=>context.queryClient.ensureQueryData(storefrontQuery),
  head: ({loaderData}) => ({
    meta: [
      { title: "GEVGA 3D — Estúdio & Loja 3D" },
      {
        name: "description",
        content:
          "Peças autorais impressas em 3D para casa, escritório e setup. Explore o catálogo GEVGA 3D e encomende pelo WhatsApp.",
      },
      { property: "og:title", content: "GEVGA 3D — Estúdio & Loja 3D" },
      {
        property: "og:description",
        content: "Design funcional, peças autorais e impressão 3D sob medida.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {property:'og:image',content:typeof loaderData?.settings?.['preview_image_url']==='string' ? loaderData.settings['preview_image_url'] : defaultArtwork.url},
      {name:'twitter:image',content:typeof loaderData?.settings?.['preview_image_url']==='string' ? loaderData.settings['preview_image_url'] : defaultArtwork.url},
    ],
  }),
  component: StorefrontScreen,
});
