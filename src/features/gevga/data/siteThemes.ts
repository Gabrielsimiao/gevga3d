import asset5 from "@/assets/theme_halloween_banner_1796614482208.jpg.asset.json";
import asset4 from "@/assets/theme_namorados_banner_1796614481135.jpg.asset.json";
import asset3 from "@/assets/theme_pascoa_banner_1796614480306.jpg.asset.json";
import asset2 from "@/assets/theme_black_friday_1796614479898.jpg.asset.json";
import asset1 from "@/assets/theme_natal_banner_1796614480506.jpg.asset.json";
import asset0 from "@/assets/theme_default_studio_1796614479488.jpg.asset.json";
import { SiteTheme } from "../types";

export const INITIAL_SITE_THEMES: SiteTheme[] = [
  {
    id: "default",
    name: "Tema padrão",
    description:
      "Visual clássico, limpo e arquitetônico da vitrine durante todo o ano, com foco total nos produtos 3D.",
    isDefault: true,
    previewImageUrl: asset0.url,
    promoHighlight: "",
    heroEyebrow: "Estúdio & Loja 3D",
    heroTitle: "Peças autorais impressas em 3D para casa, escritório e setup",
    heroSubtitle:
      "Objetos funcionais, organizadores modulares e luminárias produzidos em impressão 3D com materiais selecionados e acabamento premium.",
    heroCtaLabel: "Explorar catálogo",
    highlightTitle: "Produção sob medida com precisão milimétrica",
    highlightDescription:
      "Cada peça é fatiada, calibrada e inspecionada no ateliê para garantir resistência mecânica e visual limpo.",
    palette: {
      pageBg: "#F8FAFC",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#F1F5F9",
      border: "#E2E8F0",
      textPrimary: "#0F172A",
      textMuted: "#475569",
      primary: "#2563EB",
      primaryText: "#FFFFFF",
      accent: "#1D4ED8",
      heroBg: "#FFFFFF",
      heroText: "#0F172A",
      heroMuted: "#475569",
      promoBg: "#0F172A",
      promoText: "#F8FAFC",
      footerBg: "#0F172A",
      footerText: "#CBD5E1",
      isDark: false,
    },
    buttonShape: "rounded-xl",
    sectionStyle: "clean",
    decorativeMotif: "default",
  },
  {
    id: "natal",
    name: "Natal",
    description:
      "Paleta pinheiro profundo, dourado festivo e detalhes natalinos acolhedores para presentes de fim de ano.",
    previewImageUrl: asset1.url,
    promoHighlight: "Especial de Natal · Presentes criativos e decoração festiva impressos em 3D",
    heroEyebrow: "Edição de Natal",
    heroTitle: "Presentes memoráveis e decoração natalina em impressão 3D",
    heroSubtitle:
      "Surpreenda com peças autorais, enfeites geométricos e itens para o setup feitos especialmente para a temporada de festas.",
    heroCtaLabel: "Ver presentes de Natal",
    highlightTitle: "Curadoria festiva para presentear com originalidade",
    highlightDescription:
      "Embalagem cuidadosa, tons clássicos de fim de ano e produção ágil para suas encomendas natalinas.",
    palette: {
      pageBg: "#FAF7F2",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#F1F5EF",
      border: "#E3DDD1",
      textPrimary: "#143326",
      textMuted: "#4B5E54",
      primary: "#B91C1C",
      primaryText: "#FFFFFF",
      accent: "#C9932B",
      heroBg: "#123828",
      heroText: "#FAF7F2",
      heroMuted: "#D6E4DC",
      promoBg: "#8B1A1A",
      promoText: "#FFF8EB",
      footerBg: "#0E291E",
      footerText: "#D6E4DC",
      isDark: false,
    },
    buttonShape: "rounded-xl",
    sectionStyle: "editorial",
    decorativeMotif: "natal",
  },
  {
    id: "black-friday",
    name: "Black Friday",
    description:
      "Visual escuro de alto contraste em preto carbono e dourado âmbar para destacar campanhas promocionais.",
    previewImageUrl: asset2.url,
    promoHighlight: "Semana Black Friday · Seleção especial de acessórios e kits em destaque",
    heroEyebrow: "Black Friday 3D",
    heroTitle: "Design industrial em preto fosco com condições especiais de temporada",
    heroSubtitle:
      "Eleve seu setup com suportes articulados, organizadores modulares e acessórios técnicos em acabamento escuro.",
    heroCtaLabel: "Conferir seleção",
    highlightTitle: "Campanha especial sem abrir mão do acabamento premium",
    highlightDescription:
      "Vitrine dedicada à linha de alta demanda com visual marcante e navegação direta.",
    palette: {
      pageBg: "#09090B",
      surfaceBg: "#141418",
      surfaceMutedBg: "#1C1C22",
      border: "#27272F",
      textPrimary: "#FAFAFA",
      textMuted: "#A1A1AA",
      primary: "#F59E0B",
      primaryText: "#09090B",
      accent: "#FBBF24",
      heroBg: "#111115",
      heroText: "#FAFAFA",
      heroMuted: "#A1A1AA",
      promoBg: "#F59E0B",
      promoText: "#09090B",
      footerBg: "#050507",
      footerText: "#A1A1AA",
      isDark: true,
    },
    buttonShape: "rounded-md",
    sectionStyle: "framed",
    decorativeMotif: "black-friday",
  },
  {
    id: "pascoa",
    name: "Páscoa",
    description:
      "Atmosfera leve em creme, sálvia e terracota suave com elementos geométricos de Páscoa.",
    previewImageUrl: asset3.url,
    promoHighlight: "Coleção de Páscoa · Peças decorativas e lembranças criativas em 3D",
    heroEyebrow: "Especial de Páscoa",
    heroTitle: "Decoração delicada e lembranças criativas para celebrar a Páscoa",
    heroSubtitle:
      "Cachepôs, miniaturas facetadas e objetos decorativos em tons suaves que renovam qualquer ambiente.",
    heroCtaLabel: "Explorar coleção",
    highlightTitle: "Texturas foscas e paleta acolhedora de outono",
    highlightDescription:
      "Peças versáteis para mesa posta, presentes afetivos e composição de interiores.",
    palette: {
      pageBg: "#FBF8F3",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#F3EEE5",
      border: "#E8DFD1",
      textPrimary: "#2F362C",
      textMuted: "#636B5E",
      primary: "#6B8068",
      primaryText: "#FFFFFF",
      accent: "#C97B59",
      heroBg: "#F4EFE6",
      heroText: "#2A3127",
      heroMuted: "#5D6558",
      promoBg: "#6B8068",
      promoText: "#FFFFFF",
      footerBg: "#2F362C",
      footerText: "#E8DFD1",
      isDark: false,
    },
    buttonShape: "rounded-full",
    sectionStyle: "editorial",
    decorativeMotif: "pascoa",
  },
  {
    id: "dia-dos-namorados",
    name: "Dia dos Namorados",
    description:
      "Estética romântica em vinho suave, rosé e linho quente para destacar presentes personalizados.",
    previewImageUrl: asset4.url,
    promoHighlight: "Dia dos Namorados · Presentes personalizados e peças afetivas em 3D",
    heroEyebrow: "Dia dos Namorados",
    heroTitle: "Presentes únicos impressos em 3D para surpreender quem você ama",
    heroSubtitle:
      "Luminárias aconchegantes, vasos escultóricos e acessórios pensados para transformar o cantinho especial a dois.",
    heroCtaLabel: "Escolher presente",
    highlightTitle: "Design afetivo com acabamento impecável",
    highlightDescription:
      "Combine peças decorativas e utilitários para criar um presente exclusivo.",
    palette: {
      pageBg: "#FDF7F7",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#F9ECEE",
      border: "#EEDADF",
      textPrimary: "#4A1D2B",
      textMuted: "#7A4C59",
      primary: "#BE185D",
      primaryText: "#FFFFFF",
      accent: "#E11D48",
      heroBg: "#581C2E",
      heroText: "#FFF5F7",
      heroMuted: "#F3D0DB",
      promoBg: "#9D174D",
      promoText: "#FFF5F7",
      footerBg: "#4A1D2B",
      footerText: "#F3D0DB",
      isDark: false,
    },
    buttonShape: "rounded-full",
    sectionStyle: "editorial",
    decorativeMotif: "namorados",
  },
  {
    id: "dia-das-maes",
    name: "Dia das Mães",
    description:
      "Visual caloroso com pétala suave, terracota e detalhes botânicos delicados para homenagear as mães.",
    promoHighlight: "Dia das Mães · Vasos arquitetônicos, luminárias e presentes com afeto",
    heroEyebrow: "Especial Dia das Mães",
    heroTitle: "Beleza, iluminação e design para tornar o dia dela inesquecível",
    heroSubtitle:
      "Peças decorativas autorais, luminárias translúcidas e organizadores elegantes feitos com cuidado em cada camada.",
    heroCtaLabel: "Ver sugestões de presente",
    highlightTitle: "Feito com precisão e atenção em cada detalhe",
    highlightDescription:
      "Uma vitrine serena e acolhedora para valorizar presentes de decoração e bem-estar.",
    palette: {
      pageBg: "#FCF7F4",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#F7EDE7",
      border: "#EADAD1",
      textPrimary: "#3D2722",
      textMuted: "#735852",
      primary: "#C2593F",
      primaryText: "#FFFFFF",
      accent: "#D97757",
      heroBg: "#F6EAE3",
      heroText: "#3D2722",
      heroMuted: "#6D524B",
      promoBg: "#B34D35",
      promoText: "#FFFFFF",
      footerBg: "#3D2722",
      footerText: "#EADAD1",
      isDark: false,
    },
    buttonShape: "rounded-xl",
    sectionStyle: "editorial",
    decorativeMotif: "maes",
  },
  {
    id: "dia-dos-pais",
    name: "Dia dos Pais",
    description:
      "Paleta azul-marinho, grafite técnico e bronze sóbrio ideal para presentes de escritório, setup e bancada.",
    promoHighlight: "Dia dos Pais · Suportes, organizadores modulares e acessórios para setup",
    heroEyebrow: "Especial Dia dos Pais",
    heroTitle: "Organização inteligente e peças técnicas para o escritório e oficina",
    heroSubtitle:
      "Suportes para headphone, organizadores hexagonais e acessórios robustos com acabamentos foscos e alta durabilidade.",
    heroCtaLabel: "Explorar presentes",
    highlightTitle: "Funcionalidade e resistência no uso diário",
    highlightDescription:
      "Vitrine inspirada em engenharia de precisão para quem valoriza ordem e praticidade.",
    palette: {
      pageBg: "#F4F6F9",
      surfaceBg: "#FFFFFF",
      surfaceMutedBg: "#EAEFF5",
      border: "#D6DFEA",
      textPrimary: "#0F223D",
      textMuted: "#4A5D78",
      primary: "#1E3A5F",
      primaryText: "#FFFFFF",
      accent: "#B45309",
      heroBg: "#0F223D",
      heroText: "#F8FAFC",
      heroMuted: "#CBD5E1",
      promoBg: "#1E3A5F",
      promoText: "#F8FAFC",
      footerBg: "#0B182C",
      footerText: "#CBD5E1",
      isDark: false,
    },
    buttonShape: "rounded-md",
    sectionStyle: "framed",
    decorativeMotif: "pais",
  },
  {
    id: "halloween",
    name: "Halloween",
    description:
      "Clima noturno em grafite escuro, roxo profundo e laranja âmbar luminoso para edições temáticas.",
    previewImageUrl: asset5.url,
    promoHighlight: "Edição Halloween · Peças temáticas e luminárias com atmosfera misteriosa",
    heroEyebrow: "Especial Halloween",
    heroTitle: "Luminárias e esculturas geométricas com atmosfera noturna em 3D",
    heroSubtitle:
      "Lanternas facetadas, difusores translúcidos e itens temáticos que criam efeitos de luz únicos no ambiente.",
    heroCtaLabel: "Ver coleção temática",
    highlightTitle: "Brilho âmbar e geometria sombria sob medida",
    highlightDescription:
      "Visual temático envolvente sem perder a clareza de navegação e escolha dos produtos.",
    palette: {
      pageBg: "#110E1A",
      surfaceBg: "#1B1629",
      surfaceMutedBg: "#251E38",
      border: "#342B4F",
      textPrimary: "#F5F3FF",
      textMuted: "#B8AED4",
      primary: "#EA580C",
      primaryText: "#FFFFFF",
      accent: "#F97316",
      heroBg: "#171224",
      heroText: "#FFF7ED",
      heroMuted: "#D2C8EA",
      promoBg: "#EA580C",
      promoText: "#FFFFFF",
      footerBg: "#0B0912",
      footerText: "#B8AED4",
      isDark: true,
    },
    buttonShape: "rounded-xl",
    sectionStyle: "framed",
    decorativeMotif: "halloween",
  },
];

export type ThemeScheduleStatus = "none" | "scheduled" | "active" | "ended";

export function getThemeScheduleStatus(
  theme: SiteTheme,
  now: Date = new Date(),
): ThemeScheduleStatus {
  const schedule = theme.schedule;
  if (!schedule || !schedule.startAt || !schedule.endAt) return "none";
  const start = new Date(schedule.startAt);
  const end = new Date(schedule.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "none";

  const nowMs = now.getTime();
  if (!schedule.enabled) {
    return nowMs > end.getTime() ? "ended" : "none";
  }
  if (nowMs < start.getTime()) return "scheduled";
  if (nowMs <= end.getTime()) return "active";
  return "ended";
}

export interface ResolvedSiteThemeResult {
  theme: SiteTheme;
  source: "manual" | "scheduled";
}

export function resolveEffectiveSiteTheme(
  themes: SiteTheme[],
  manualThemeId: string,
  now: Date = new Date(),
): ResolvedSiteThemeResult {
  const nowMs = now.getTime();

  // Check if any non-default theme has an active scheduled window right now
  const scheduledMatch = themes.find((t) => {
    if (t.isDefault || !t.schedule?.enabled) return false;
    const start = new Date(t.schedule.startAt).getTime();
    const end = new Date(t.schedule.endAt).getTime();
    if (Number.isNaN(start) || Number.isNaN(end)) return false;
    return nowMs >= start && nowMs <= end;
  });

  if (scheduledMatch) {
    return { theme: scheduledMatch, source: "scheduled" };
  }

  const manualTheme =
    themes.find((t) => t.id === manualThemeId) || themes.find((t) => t.isDefault) || themes[0];

  if (!manualTheme) throw new Error("No storefront themes configured");
  return { theme: manualTheme, source: "manual" };
}

export function formatDateTimeBr(isoDateTime: string): string {
  if (!isoDateTime) return "";
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const yyyy = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}
