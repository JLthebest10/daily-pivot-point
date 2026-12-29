import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import { toast } from "sonner";

import { ParticlePhoto } from "@/components/profile/ParticlePhoto";
import { ProfilePhotoSheet } from "@/components/profile/ProfilePhotoSheet";
import { useDarkGround } from "@/hooks/use-ground";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";
import { PLAIN_AVATAR, loadPhoto, normalizeAvatar, type AvatarSettings } from "@/lib/avatar-particles";
import { PHOTO_CACHE_KEY, PHOTO_LIGHT_CACHE_KEY, readMediaCache, writeMediaCache } from "@/lib/media-cache";
import { cn } from "@/lib/utils";

const photoKey = (path: string | null | undefined) => ["profile-photo", path] as const;
/** Larger screens show it larger. */
const LARGE = 1.26;
const BOX = "size-(--photo) sm:size-[calc(var(--photo)*1.26)]";

/** The person's photo on Hoje, drawn the way they chose; a tap opens the choices. */
export function ProfilePhoto() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const qc = useQueryClient();
  const dark = useDarkGround();
  const [open, setOpen] = useState(false);
  // A new sheet each time: what was not saved is forgotten.
  const [visit, setVisit] = useState(0);
  const [uploading, setUploading] = useState(false);
  const path = profile?.avatar_url;
  const chosen = useMemo(() => normalizeAvatar(profile?.avatar_settings), [profile?.avatar_settings]);
  const settings = chosen ?? PLAIN_AVATAR;
  const { data: photo } = useQuery({
    queryKey: photoKey(path),
    enabled: !!path,
    staleTime: Infinity,
    queryFn: async () => {
      if (/^https?:\/\//.test(path!)) return loadPhoto(path!);
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return loadPhoto(data.signedUrl);
    },
  });

  // The last drawing paints at once on a cold open, while the photo itself downloads.
  const [drawings] = useState(() => ({
    dark: readMediaCache(PHOTO_CACHE_KEY),
    light: readMediaCache(PHOTO_LIGHT_CACHE_KEY),
  }));
  const cached = profile && !path ? null : drawings[dark ? "dark" : "light"];
  const keepDrawing = useCallback((canvas: HTMLCanvasElement, onDark: boolean) => {
    try {
      writeMediaCache(onDark ? PHOTO_CACHE_KEY : PHOTO_LIGHT_CACHE_KEY, canvas.toDataURL("image/png"));
    } catch {
      /* best-effort */
    }
  }, []);

  async function save(next: AvatarSettings, newPhoto: HTMLCanvasElement | null) {
    if (!profile || uploading) return;
    setUploading(true);
    try {
      let avatar_url = profile.avatar_url;
      if (newPhoto) {
        const file = await new Promise<Blob | null>((done) => newPhoto.toBlob(done, "image/jpeg", 0.9));
        avatar_url = `${profile.id}/profile/${crypto.randomUUID()}.jpg`;
        const { error } = file
          ? await supabase.storage.from("media").upload(avatar_url, file, { contentType: "image/jpeg", upsert: false })
          : { error: true };
        if (error) {
          toast.error("Não foi possível enviar sua foto. Tente novamente.");
          return;
        }
        qc.setQueryData(photoKey(avatar_url), newPhoto);
      }
      await update.mutateAsync({ ...(newPhoto && { avatar_url }), avatar_settings: next });
      setOpen(false);
      toast.success("Foto de perfil atualizada");
    } catch {
      /* the profile update says what went wrong */
    } finally {
      setUploading(false);
    }
  }

  const plain = settings.style === "foto";
  const filled = !!photo || !!cached;
  return (
    <div className="shrink-0" style={{ "--photo": `${filled ? settings.size : PLAIN_AVATAR.size}px` } as React.CSSProperties}>
      <button
        type="button"
        aria-label={filled ? "Alterar foto de perfil" : "Adicionar foto de perfil"}
        aria-haspopup="dialog"
        onClick={() => {
          setVisit((v) => v + 1);
          setOpen(true);
        }}
        className={cn(
          "plain-control relative flex items-center justify-center rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
          BOX,
        )}
      >
        {photo ? (
          <ParticlePhoto photo={photo} settings={settings} size={Math.round(settings.size * LARGE)} className="size-full" onPainted={keepDrawing} />
        ) : cached ? (
          <img src={cached} alt="" className="size-full rounded-full object-cover" />
        ) : (
          <Camera className="size-7 text-muted-foreground" strokeWidth={1.5} />
        )}
        {(plain || !filled) && (
          <>
            <span aria-hidden="true" className="absolute inset-0 rounded-full border border-foreground/70" />
            <span aria-hidden="true" className="absolute bottom-0.5 right-0 size-3.5 rounded-full border-2 border-background bg-foreground" />
          </>
        )}
      </button>
      {visit > 0 && (
        <ProfilePhotoSheet
          key={visit}
          open={open}
          onOpenChange={setOpen}
          name={profile?.name || "você"}
          photo={photo ?? null}
          settings={chosen}
          saving={uploading}
          onSave={(next, newPhoto) => void save(next, newPhoto)}
        />
      )}
    </div>
  );
}
