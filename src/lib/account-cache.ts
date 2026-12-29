import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * The app keeps copies of account data in localStorage so screens open instantly.
 * Those copies belong to one account: they are erased on sign-out and whenever a
 * different account opens the app on this device.
 */
const OWNER_KEY = "lifehub-cache-owner";
/** Device preferences, not account data. */
const KEEP = new Set(["lifehub-theme", "lifehub-device-id"]);

export function clearAccountCache() {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (key?.startsWith("lifehub-") && !KEEP.has(key)) localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable: nothing was cached */
  }
}

/** Call before any screen reads the cache. Erases copies left by another account. */
export function claimAccountCache(userId: string, queryClient: QueryClient) {
  try {
    if (localStorage.getItem(OWNER_KEY) === userId) return;
    clearAccountCache();
    queryClient.clear();
    localStorage.setItem(OWNER_KEY, userId);
  } catch {
    /* storage unavailable: nothing was cached */
  }
}

/** Signs out and erases this account's copies. Throws if the session could not be ended. */
export async function signOutAndClear(queryClient: QueryClient) {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Não foi possível sair. Verifique a internet e tente novamente.");
  await queryClient.cancelQueries();
  queryClient.clear();
  clearAccountCache();
}
