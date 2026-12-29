import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

import { AVATAR_LIMITS, cropOf, keepInside, type AvatarSettings } from "@/lib/avatar-particles";

const SIDE = 132;

/** The photo itself, to drag and pinch until the face fills the circle. */
export function PhotoFraming({
  photo,
  value,
  onChange,
}: {
  photo: HTMLCanvasElement;
  value: AvatarSettings;
  onChange: (value: AvatarSettings) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  // Several moves can arrive before the next render.
  const latest = useRef(value);
  latest.current = value;

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, SIDE * 3, SIDE * 3);
    ctx.drawImage(photo, ...cropOf(value, photo.width, photo.height), 0, 0, SIDE * 3, SIDE * 3);
  }, [photo, value]);

  function change(next: AvatarSettings) {
    const zoom = Math.min(AVATAR_LIMITS.zoom[1], Math.max(AVATAR_LIMITS.zoom[0], next.zoom));
    latest.current = keepInside({ ...next, zoom }, photo.width, photo.height);
    onChange(latest.current);
  }
  function move(dx: number, dy: number, scale = 1) {
    const now = latest.current;
    const perPixel = Math.min(photo.width, photo.height) / now.zoom / SIDE;
    change({
      ...now,
      x: now.x - (dx * perPixel) / photo.width,
      y: now.y - (dy * perPixel) / photo.height,
      zoom: now.zoom * scale,
    });
  }
  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function onPointerMove(e: PointerEvent) {
    const before = fingers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, now);
    if (!other) return move(now.x - before.x, now.y - before.y);
    const spread = Math.hypot(before.x - other.x, before.y - other.y);
    const scale = spread > 0 ? Math.hypot(now.x - other.x, now.y - other.y) / spread : 1;
    move((now.x - before.x) / 2, (now.y - before.y) / 2, scale);
  }
  const release = (e: PointerEvent) => fingers.current.delete(e.pointerId);
  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
    if (!step) return;
    e.preventDefault();
    move(step[0]!, step[1]!);
  }

  return (
    <canvas
      ref={canvas}
      width={SIDE * 3}
      height={SIDE * 3}
      role="img"
      tabIndex={0}
      aria-label="Enquadramento da foto. Arraste ou use as setas do teclado para mover."
      style={{ width: SIDE, height: SIDE }}
      className="shrink-0 cursor-grab touch-none select-none rounded-full border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
    />
  );
}
