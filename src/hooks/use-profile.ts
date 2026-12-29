import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/db";
import { toast } from "sonner";

export type Profile = {
  id: string;
  name: string;
  avatar_url: string | null;
  /** How the photo is drawn; null until the person chooses (see `normalizeAvatar`). */
  avatar_settings?: import("@/lib/avatar-particles").AvatarSettings | null;
  /** Texts of Hoje as the person arranged them; null = the app's own (see `normalizeHomeLayout`). */
  home_layout?: import("@/lib/home-layout").HomeLayout | null;
  theme: string;
  weekly_workout_goal: number;
  monthly_savings_goal: number;
  modules: string[];
  hidden_modules: string[];
  primary_color: string | null;
  background_color: string | null;
  glass_opacity: number;
  background_settings: import("@/lib/background").BackgroundSettings;
  onboarded: boolean;
};

const PROFILE_CACHE_KEY = "lifehub-profile-cache";

function readCachedProfile(): Profile | undefined {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : undefined;
  } catch {
    return undefined;
  }
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    // Last known profile paints immediately on cold open (name, wallpaper settings,
    // photo path); the query still refetches and replaces it silently.
    initialData: readCachedProfile,
    initialDataUpdatedAt: 0,
    queryFn: async (): Promise<Profile | null> => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await db
        .from("profiles")
        .select("*")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        try { localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(data)); } catch { /* best-effort */ }
        return data as Profile;
      }
      const { data: created, error: insertError } = await db
        .from("profiles")
        .insert({ id: auth.user.id, name: auth.user.email?.split("@")[0] ?? "" })
        .select()
        .single();
      if (insertError) throw insertError;
      return created as Profile;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Partial<Profile>) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada.");
      const { error } = await db.from("profiles").update(values).eq("id", auth.user.id);
      if (error) throw error;
    },
    onMutate: async (values: Partial<Profile>) => {
      await qc.cancelQueries({ queryKey: ["profile"] });
      const prev = qc.getQueryData<Profile | null>(["profile"]);
      if (prev) qc.setQueryData(["profile"], { ...prev, ...values });
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx) qc.setQueryData(["profile"], ctx.prev);
      toast.error(e.message || "Não foi possível salvar. Tente novamente.");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}
