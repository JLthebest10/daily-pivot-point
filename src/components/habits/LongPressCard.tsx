import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

import { Surface } from "@/components/Surface";
const HOLD_TIME_MS = 550;
const MOVE_TOLERANCE_PX = 12;

export function LongPressCard({
  label,
  active,
  onActivate,
  onDelete,
  className,
  children,
}: {
  label: string;
  active: boolean;
  onActivate: () => void;
  onDelete: () => void;
  className?: string;
  children: ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  function cancelHold() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  }

  useEffect(() => cancelHold, []);

  function activate() {
    cancelHold();
    onActivate();
    navigator.vibrate?.(45);
  }

  function handlePointerDown(event: PointerEvent<HTMLLIElement>) {
    if (!event.isPrimary || (event.target as HTMLElement).closest("button, a, input")) return;
    start.current = { x: event.clientX, y: event.clientY };
    timer.current = setTimeout(activate, HOLD_TIME_MS);
  }

  function handlePointerMove(event: PointerEvent<HTMLLIElement>) {
    if (!start.current) return;
    const distance = Math.hypot(
      event.clientX - start.current.x,
      event.clientY - start.current.y,
    );
    if (distance > MOVE_TOLERANCE_PX) cancelHold();
  }

  return (
    <li
      tabIndex={0}
      role="group"
      aria-label={`${label}. Pressione e segure para remover deste dia.`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onContextMenu={(event) => {
        event.preventDefault();
        activate();
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          activate();
        }
      }}
      className={cn(
        "rounded-xl outline-none transition-[box-shadow,transform] focus-visible:ring-2 focus-visible:ring-ring",
        active && "ring-2 ring-destructive/60",
      )}
    ><Surface className={cn("relative flex select-none items-center gap-3 px-4 py-3 [-webkit-touch-callout:none]", className)}>
      {active && (
        <button
          type="button"
          aria-label={`Excluir ${label} deste dia`}
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className="absolute -left-2 -top-2 z-10 flex size-7 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <X className="size-4" strokeWidth={3} />
        </button>
      )}
      {children}
    </Surface></li>
  );
}
