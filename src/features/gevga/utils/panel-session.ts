import { supabase } from "@/integrations/supabase/client";

const PANEL_SESSION_CACHE_MS = 60_000;

let cachedUser: { id: string; expiresAt: number } | null = null;
let pendingVerification: Promise<string | null> | null = null;
let cacheGeneration = 0;

export function clearPanelSessionCache() {
  cachedUser = null;
  pendingVerification = null;
  cacheGeneration += 1;
}

export async function getVerifiedPanelUserId(): Promise<string | null> {
  if (cachedUser && cachedUser.expiresAt > Date.now()) return cachedUser.id;
  if (pendingVerification) return pendingVerification;

  const generation = cacheGeneration;
  const verification = (async () => {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (generation !== cacheGeneration) return null;
      if (error || !data.user) {
        cachedUser = null;
        return null;
      }

      const { data: verified, error: verifyError } = await supabase.rpc("panel_session_verified");
      if (generation !== cacheGeneration) return null;
      if (verifyError || !verified) {
        cachedUser = null;
        return null;
      }

      cachedUser = { id: data.user.id, expiresAt: Date.now() + PANEL_SESSION_CACHE_MS };
      return data.user.id;
    } catch {
      cachedUser = null;
      return null;
    }
  })();
  pendingVerification = verification;

  try {
    return await verification;
  } finally {
    if (pendingVerification === verification) pendingVerification = null;
  }
}
