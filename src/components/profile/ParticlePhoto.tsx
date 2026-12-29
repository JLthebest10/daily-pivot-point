import { useLayoutEffect, useMemo, useRef } from "react";

import { useDarkGround } from "@/hooks/use-ground";
import { paintPhoto, readTones, type AvatarSettings } from "@/lib/avatar-particles";
import { cn } from "@/lib/utils";

/** The photo as chosen in the editor, filling the box given by `className`. */
export function ParticlePhoto({
  photo,
  settings,
  size,
  className,
  onPainted,
}: {
  photo: HTMLCanvasElement;
  settings: AvatarSettings;
  /** Largest side on screen, in px: sets how sharp the drawing is. */
  size: number;
  className?: string;
  onPainted?: (canvas: HTMLCanvasElement, dark: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const painted = useRef(onPainted);
  painted.current = onPainted;
  const dark = useDarkGround();
  const { x, y, zoom } = settings;
  const plain = settings.style === "foto";
  const tones = useMemo(() => (plain ? null : readTones(photo, { x, y, zoom })), [photo, x, y, zoom, plain]);
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const side = Math.round(size * Math.min(3, window.devicePixelRatio || 1));
    if (el.width !== side) el.width = el.height = side;
    paintPhoto(el, photo, tones, settings, dark);
    painted.current?.(el, dark);
  }, [photo, tones, settings, size, dark]);
  return <canvas ref={canvas} aria-hidden="true" className={cn("block", className)} />;
}
