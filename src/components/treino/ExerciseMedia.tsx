import { useEffect, useRef, useState, type RefObject, type SyntheticEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dumbbell, PersonStanding } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  isMannequinPath,
  mannequinCover,
  mannequinOf,
  mannequinVideo,
  type Mannequin,
} from "@/lib/mannequins";
import type { LibraryExercise } from "@/lib/training";
import { cn } from "@/lib/utils";

/** O que basta de um exercício para mostrá-lo: o boneco vem do nome ou da escolha em `media_path`. */
type Pictured = Pick<LibraryExercise, "name" | "media_path" | "media_type">;

/** Apaga o vídeo ou a foto que a pessoa enviou; boneco é do aplicativo e não se apaga. */
export async function deleteExerciseMedia(path: string | null | undefined) {
  if (path && !isMannequinPath(path)) await supabase.storage.from("media").remove([path]);
}

function useMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["media-url", path],
    enabled: !!path && !isMannequinPath(path),
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("media").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

/** Toca o vídeo só enquanto ele aparece na tela, para não gastar bateria nem travar a rolagem. */
function usePlayInView(video: RefObject<HTMLVideoElement | null>, src?: string, stopped = false) {
  useEffect(() => {
    const el = video.current;
    if (!el || stopped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? void el.play().catch(() => undefined) : el.pause()),
      { threshold: 0.25 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      el.pause();
    };
  }, [video, src, stopped]);
}

/**
 * O boneco se mexendo. A capa é o primeiro quadro do vídeo: aparece na hora e o movimento começa dela.
 * O arquivo vem inteiro (é pequeno) porque o iPhone só toca direto de servidores que enviam em partes.
 */
export function MannequinPlayer({
  mannequin,
  stopped = false,
}: {
  mannequin: Mannequin;
  stopped?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const { data: src } = useQuery({
    queryKey: ["mannequin", mannequin.key],
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      const res = await fetch(mannequinVideo(mannequin.key));
      if (!res.ok) throw new Error(`boneco ${res.status}`);
      return URL.createObjectURL(await res.blob());
    },
  });
  usePlayInView(video, src, stopped);
  return (
    <>
      <img src={mannequinCover(mannequin.key)} alt="" />
      {src && (
        <video
          key={src}
          ref={video}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          onPlaying={() => setPlaying(true)}
          style={{ opacity: playing ? 1 : 0 }}
        />
      )}
    </>
  );
}

/** Miniatura parada, para listas e capas. */
export function ExerciseThumb({ exercise, className }: { exercise: Pictured; className?: string }) {
  const mannequin = mannequinOf(exercise);
  const { data: url } = useMediaUrl(mannequin ? null : exercise.media_path);
  return (
    <div
      className={cn(
        "relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted",
        (mannequin || url) && "tr-studio",
        className,
      )}
      aria-hidden
    >
      {mannequin ? (
        <img
          src={mannequinCover(mannequin.key)}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : !url ? (
        <Dumbbell className="size-6 text-muted-foreground" />
      ) : exercise.media_type === "video" ? (
        <video
          src={`${url}#t=0.1`}
          preload="metadata"
          muted
          playsInline
          className="size-full object-contain"
        />
      ) : (
        <img src={url} alt="" loading="lazy" className="size-full object-contain" />
      )}
    </div>
  );
}

/** A imagem grande do cartão: o boneco; sem ele, o vídeo ou a foto que a pessoa tinha enviado. */
export function ExerciseMedia({
  exercise,
  onAdd,
  className,
}: {
  exercise: Pictured;
  /** Sem imagem: o espaço vira o botão de escolher o boneco. */
  onAdd?: (() => void) | undefined;
  className?: string;
}) {
  const mannequin = mannequinOf(exercise);
  const path = mannequin || isMannequinPath(exercise.media_path) ? null : exercise.media_path;
  const { data: src } = useMediaUrl(path);
  const [open, setOpen] = useState(false);
  // Vídeo em pé cortaria a pessoa: aparece inteiro, sobre o fundo escuro.
  const [tall, setTall] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const isVideo = exercise.media_type === "video";
  usePlayInView(video, src, open);

  if (!mannequin && !path)
    return onAdd ? (
      <button type="button" className={cn("tr-media tr-media-empty", className)} onClick={onAdd}>
        <PersonStanding aria-hidden="true" />
        Escolher boneco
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
        data-tall={(!mannequin && tall) || undefined}
        onClick={() => setOpen(true)}
        aria-label={`Ampliar ${exercise.name}`}
      >
        {mannequin ? (
          <MannequinPlayer mannequin={mannequin} stopped={open} />
        ) : (
          src &&
          (isVideo ? (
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
            <img src={src} alt={exercise.name} loading="lazy" onLoad={measure} />
          ))
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl p-3">
          <DialogTitle className="px-1 text-sm">{exercise.name}</DialogTitle>
          {mannequin ? (
            <div className="tr-media rounded-lg">
              <MannequinPlayer mannequin={mannequin} />
            </div>
          ) : (
            src &&
            (isVideo ? (
              <video
                src={src}
                controls
                playsInline
                autoPlay
                className="max-h-[70vh] w-full rounded-lg bg-foreground"
              />
            ) : (
              <img
                src={src}
                alt={exercise.name}
                className="max-h-[75vh] w-full rounded-lg object-contain"
              />
            ))
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
