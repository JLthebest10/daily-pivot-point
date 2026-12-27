import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";
import { PHOTO_CACHE_KEY, cacheImageUrl, readMediaCache, writeMediaCache } from "@/lib/media-cache";

export function ProfilePhoto() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const path = profile?.avatar_url;
  const remote = !!path && /^https?:\/\//.test(path);
  const photo = useQuery({
    queryKey: ["profile-photo", path], enabled: !!path && !remote, staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const freshUrl = remote ? path : photo.data;
  // Show the locally cached copy on the first paint, while the profile and the
  // signed URL are still loading; the fresh photo replaces it when it arrives.
  const [cachedUrl] = useState(() => readMediaCache(PHOTO_CACHE_KEY));
  const url = freshUrl ?? (profile && !path ? undefined : cachedUrl ?? undefined);
  useEffect(() => {
    if (freshUrl) cacheImageUrl(PHOTO_CACHE_KEY, freshUrl, 256);
    else if (profile && !path) writeMediaCache(PHOTO_CACHE_KEY, null);
  }, [freshUrl, profile, path]);
  async function upload(file: File) {
    if (!profile || uploading) return;
    if (!file.type.startsWith("image/")) { toast.error("Escolha uma imagem para sua foto."); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Escolha uma foto de até 10 MB."); return; }
    setUploading(true);
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const nextPath = `${profile.id}/profile/${crypto.randomUUID()}.${extension}`;
    try {
      const { error } = await supabase.storage.from("media").upload(nextPath, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      await update.mutateAsync({ avatar_url: nextPath });
      toast.success("Foto de perfil atualizada");
    } catch { toast.error("Não foi possível salvar sua foto. Tente novamente."); }
    finally { setUploading(false); }
  }
  return (
    <div className="relative shrink-0">
      <button type="button" aria-label={url ? "Alterar foto de perfil" : "Adicionar foto de perfil"} disabled={uploading} onClick={() => input.current?.click()} className="relative flex size-[76px] items-center justify-center rounded-full border border-foreground/70 bg-transparent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:size-24">
        {url ? <img src={url} alt="Sua foto de perfil" width={96} height={96} fetchPriority="high" className="size-full rounded-full object-cover" /> : <Camera className="size-7 text-muted-foreground" strokeWidth={1.5} />}
        {uploading && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70"><LoaderCircle className="size-5 animate-spin" /></span>}
        <span aria-hidden="true" className="absolute bottom-0.5 right-0 size-3.5 rounded-full border-2 border-background bg-foreground" />
      </button>
      <input ref={input} type="file" accept="image/*" aria-label="Escolher foto de perfil" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }} />
    </div>
  );
}
