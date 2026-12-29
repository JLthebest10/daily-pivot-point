import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { guardFinger } from "@/lib/finger-guard";
import { openThrough } from "@/lib/module-doorway";
import { cn } from "@/lib/utils";

/** The same length as the light that fills the shortcut (`.module-shortcut` in styles.css). */
const HOLD_MS = 460;
const MOVE_TOLERANCE_PX = 10;

/** A shortcut of Hoje: a tap opens today's list; press and hold opens the whole module. */
export function ModuleShortcut({
  to,
  module,
  onTap,
  onPrepare,
  holdable,
  className,
  children,
}: {
  to: "/habitos" | "/tarefas";
  module: string;
  onTap: () => void;
  /** The finger went down: time to fetch what the module shows. */
  onPrepare?: () => void;
  holdable: boolean;
  className?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  /** The hold already did its work: the click that follows the finger must not open the list too. */
  const opened = useRef(false);
  const guard = useRef<ReturnType<typeof guardFinger> | null>(null);
  const [holding, setHolding] = useState(false);

  function release() {
    window.clearTimeout(timer.current);
    start.current = null;
    // Once it is opening, it stays pressed until the module takes its place.
    if (opened.current) return;
    guard.current?.lift();
    setHolding(false);
  }
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      // Opening a module also ends here, and then the guard waits for the finger instead.
      if (!opened.current) guard.current?.lift();
    },
    [],
  );

  function press(event: PointerEvent<HTMLButtonElement>) {
    opened.current = false;
    if (!holdable || !event.isPrimary || event.button !== 0) return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--touch-x", `${event.clientX - box.left}px`);
    el.style.setProperty("--touch-y", `${event.clientY - box.top}px`);
    start.current = { x: event.clientX, y: event.clientY };
    guard.current?.lift();
    guard.current = guardFinger(el);
    setHolding(true);
    // The module gets ready while the finger is still down.
    onPrepare?.();
    void router.preloadRoute({ to }).catch(() => undefined);
    timer.current = window.setTimeout(() => {
      opened.current = true;
      guard.current?.cover();
      navigator.vibrate?.(18);
      openThrough(el, to);
      navigate({ to }).catch(() => {
        opened.current = false;
        setHolding(false);
      });
    }, HOLD_MS);
  }

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-description={`Toque e segure para abrir ${module}`}
      data-holding={holding || undefined}
      onPointerDown={press}
      onPointerMove={(event) => {
        const from = start.current;
        if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > MOVE_TOLERANCE_PX)
          release();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      // Android offers its own menu on a long press.
      onContextMenu={(event) => holdable && event.preventDefault()}
      onClick={() => {
        if (opened.current) return;
        onTap();
      }}
      className={cn("module-shortcut", className)}
    >
      {children}
    </button>
  );
}
