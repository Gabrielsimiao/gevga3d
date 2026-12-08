import { IconStyle, ThemeMode } from "../types";

const APPEARANCE_STORAGE_KEY = "gevga3d.appearance.v2";
const LEGACY_APPEARANCE_STORAGE_KEY = "gevga3d.appearance.v1";

export interface AppearancePreferences {
  theme: ThemeMode;
  iconStyle: IconStyle;
}

const VALID_THEMES: ThemeMode[] = ["light", "dark", "auto"];
const VALID_ICON_STYLES: IconStyle[] = ["outline", "filled", "duotone"];

export function loadSavedAppearance(): Partial<AppearancePreferences> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) {
      const legacyRaw = window.localStorage.getItem(LEGACY_APPEARANCE_STORAGE_KEY);
      if (!legacyRaw) return {};
      const legacyParsed = JSON.parse(legacyRaw) as Partial<AppearancePreferences>;
      if (legacyParsed.theme && VALID_THEMES.includes(legacyParsed.theme)) {
        return { theme: legacyParsed.theme };
      }
      return {};
    }
    const parsed = JSON.parse(raw) as Partial<AppearancePreferences>;
    const result: Partial<AppearancePreferences> = {};
    if (parsed.theme && VALID_THEMES.includes(parsed.theme)) {
      result.theme = parsed.theme;
    }
    if (parsed.iconStyle && VALID_ICON_STYLES.includes(parsed.iconStyle)) {
      result.iconStyle = parsed.iconStyle;
    }
    return result;
  } catch {
    return {};
  }
}

export function saveAppearance(preferences: AppearancePreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      APPEARANCE_STORAGE_KEY,
      JSON.stringify({
        theme: preferences.theme,
        iconStyle: preferences.iconStyle,
      }),
    );
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveTheme(theme: ThemeMode, systemPrefersDark: boolean): "light" | "dark" {
  if (theme === "auto") {
    return systemPrefersDark ? "dark" : "light";
  }
  return theme;
}

export function applyAppearanceToDocument(
  resolvedTheme: "light" | "dark",
  iconStyle: IconStyle,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", resolvedTheme);
  root.setAttribute("data-icon-style", iconStyle);
  root.style.colorScheme = resolvedTheme;
}
