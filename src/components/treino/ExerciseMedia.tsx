import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dumbbell, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId } from "@/lib/db";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export async function uploadExerciseMedia(file: File, kind: "image" | "video") {
  const uid = await currentUserId();
  const ext = (file.name.split(".").pop() || (kind === "video" ? "mp4" : "jpg")).toLowerCase();
  const path = `${uid}/exercises/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, {
      cacheControl: "31536000",
      upsert: false,
      ...(file.type ? { contentType: file.type } : {}),
    });
  if (error) throw error;
  return path;
}

export async function deleteExerciseMedia(path: string | null | undefined) {
  if (path) await supabase.storage.from("media").remove([path]);
}

export function useMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["media-url", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

/** Miniatura à direita do cartão; toque abre o vídeo (com controles) ou amplia a imagem. */
export function ExerciseThumb({
  path,
  type,
  name,
  className,
  interactive = true,
}: {
  path: string | null | undefined;
  type: "image" | "video" | null | undefined;
  name: string;
  className?: string;
  interactive?: boolean;
}) {
  const url = useMediaUrl(path);
  const [open, setOpen] = useState(false);
  const box = cn(
    "relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted",
    className,
  );

  if (!path || !type || !interactive) {
    if (path && type && url.data)
      return (
        <div className={box} aria-hidden>
          {type === "video" ? (
            <video
              src={`${url.data}#t=0.1`}
              preload="metadata"
              muted
              playsInline
              className="size-full object-contain"
            />
          ) : (
            <img src={url.data} alt="" loading="lazy" className="size-full object-contain" />
          )}
        </div>
      );
    return (
      <div className={box} aria-hidden>
        <Dumbbell className="size-6 text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        className={cn(
          box,
          "cursor-pointer ring-offset-2 transition-transform hover:ring-2 hover:ring-primary/40 active:scale-95",
        )}
        onClick={() => setOpen(true)}
        aria-label={type === "video" ? `Ver vídeo de ${name}` : `Ampliar imagem de ${name}`}
      >
        {url.data &&
          (type === "video" ? (
            <video
              src={`${url.data}#t=0.1`}
              preload="metadata"
              muted
              playsInline
              className="size-full object-contain"
            />
          ) : (
            <img src={url.data} alt={name} loading="lazy" className="size-full object-contain" />
          ))}
      </button>
      <MediaDialog open={open} onOpenChange={setOpen} url={url.data} type={type} name={name} />
    </>
  );
}

function MediaDialog({
  open,
  onOpenChange: setOpen,
  url,
  type,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string | undefined;
  type: "image" | "video";
  name: string;
}) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg p-3">
        <DialogTitle className="px-1 text-sm">{name}</DialogTitle>
        {url &&
          (type === "video" ? (
            <video
              src={url}
              controls
              playsInline
              autoPlay
              className="max-h-[70vh] w-full rounded-lg bg-foreground"
            />
          ) : (
            <img src={url} alt={name} className="max-h-[75vh] w-full rounded-lg object-contain" />
          ))}
      </DialogContent>
    </Dialog>
  );
}

/** A mídia grande do cartão: o vídeo toca sozinho, sem som, só enquanto aparece na tela. */
export function ExerciseMedia({
  path,
  type,
  name,
  onAdd,
  className,
}: {
  path: string | null | undefined;
  type: "image" | "video" | null | undefined;
  name: string;
  /** Sem mídia: o espaço vira o botão de adicionar. */
  onAdd?: (() => void) | undefined;
  className?: string;
}) {
  const url = useMediaUrl(path);
  const [open, setOpen] = useState(false);
  // Vídeo em pé cortaria a pessoa: aparece inteiro, sobre o fundo escuro.
  const [tall, setTall] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const src = url.data;

  useEffect(() => {
    const el = video.current;
    if (!el || open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? void el.play().catch(() => undefined) : el.pause()),
      { threshold: 0.25 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      el.pause();
    };
  }, [src, open]);

  if (!path || !type)
    return onAdd ? (
      <button type="button" className={cn("tr-media tr-media-empty", className)} onClick={onAdd}>
        <Video aria-hidden="true" />
        Adicionar vídeo ou foto
      </button>
    ) : (
      <div className={cn("tr-media tr-media-empty", className)} aria-hidden="true">
        <Dumbbell />
      </div>
    );

  const measure = (e: SyntheticEvent<HTMLVideoElement | HTMLImageElement>) => {
    const el = e.currentTarget;
    setTall(
      el instanceof HTMLVideoElement
        ? el.videoHeight > el.videoWidth
        : el.naturalHeight > el.naturalWidth,
    );
  };
  return (
    <>
      <button
        type="button"
        className={cn("tr-media", className)}
        data-tall={tall || undefined}
        onClick={() => setOpen(true)}
        aria-label={type === "video" ? `Ver vídeo de ${name}` : `Ampliar imagem de ${name}`}
      >
        {src &&
          (type === "video" ? (
            <video
              ref={video}
              src={`${src}#t=0.1`}
              preload="metadata"
              muted
              loop
              playsInline
              onLoadedMetadata={measure}
            />
          ) : (
            <img src={src} alt={name} loading="lazy" onLoad={measure} />
          ))}
      </button>
      <MediaDialog open={open} onOpenChange={setOpen} url={src} type={type} name={name} />
    </>
  );
}
