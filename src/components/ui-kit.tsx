import { useEffect, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { Surface } from "@/components/Surface";
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-sm font-medium text-muted-foreground">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Surface className="flex flex-col items-center px-6 py-12 text-center">
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>}
      {actionLabel && onAction && (
        <Button className="mt-5" size="sm" onClick={onAction}>
          <Plus className="size-4" /> {actionLabel}
        </Button>
      )}
    </Surface>
  );
}

export function LoadingList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Surface className="px-4 py-3 text-sm text-destructive">
      Não foi possível carregar. {(error as Error).message}
    </Surface>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone,
  className,
}: {
  label: string;
  value: string;
  hint?: string | undefined;
  tone?: "positive" | "negative" | string | undefined;
  className?: string;
}) {
  return (
    <Surface className={cn("px-4 py-3.5", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "num mt-1 text-xl font-semibold tracking-tight",
          tone === "positive" && "text-primary",
          tone === "negative" && "text-destructive",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </Surface>
  );
}

export function Bar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary transition-all duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/** Follows `target` with a critically damped spring, so rings and numbers move together. */
export function useSpringNumber(target: number) {
  const [shown, setShown] = useState(target);
  const state = useRef({ x: target, v: 0 });
  useEffect(() => {
    const s = state.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.x = target;
      s.v = 0;
      setShown(target);
      return;
    }
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      s.v += ((target - s.x) * 190 - s.v * 27.5) * dt;
      s.x += s.v * dt;
      if (Math.abs(target - s.x) < 0.05 && Math.abs(s.v) < 0.05) {
        s.x = target;
        s.v = 0;
        setShown(target);
        return;
      }
      setShown(s.x);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

/** How strongly a finished ring keeps glowing after its flash. */
const HALO_REST = 0.5;

export function CircularProgress({
  value,
  label,
  hint,
  size = 132,
  prominent = false,
}: {
  value: number;
  label?: string;
  hint?: string;
  size?: number;
  prominent?: boolean;
}) {
  const v = Math.min(100, Math.max(0, useSpringNumber(Math.min(100, Math.max(0, value)))));
  // "100%" needs a smaller size. The same spring as the count, started by the same tap, so the
  // number shrinks while it climbs and is already the right size when it gets there.
  const wide = useSpringNumber(value >= 100 ? 100 : 0) / 100;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // Lights up only once the ring has visibly closed, not at the tap that closes it.
  const full = value >= 100 && v >= 99.5;
  const halo = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!full || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const flash = halo.current?.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: HALO_REST }],
      { duration: 1100, easing: "ease-out" },
    );
    return () => flash?.cancel();
  }, [full]);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <span ref={halo} aria-hidden className="ring-halo" style={{ opacity: full ? HALO_REST : 0 }} />
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn("transition-[stroke] duration-500", full ? "stroke-success" : "stroke-primary")}
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span data-text={prominent ? "percent" : undefined} style={prominent ? { transform: `scale(${1 - 0.15 * wide})` } : undefined} className={prominent ? "productivity-number num font-bold" : "num text-2xl font-semibold tracking-tight"}>{Math.round(v)}%</span>
        {label && <span data-text={prominent ? "percent-label" : undefined} className={prominent ? "mt-1.5 font-medium text-muted-foreground" : "text-[11px] text-muted-foreground"}>{label}</span>}
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </div>
    </div>
  );
}

/** Faixa visual dos últimos dias: mostra se o hábito foi cumprido em cada dia. */
export function DayTrack({
  days,
}: {
  days: { date: string; done: boolean; scheduled: boolean; label: string }[];
}) {
  return (
    <div className="flex gap-1">
      {days.map((d) => (
        <span
          key={d.date}
          title={`${d.label}${d.scheduled ? (d.done ? " · concluído" : " · não concluído") : " · fora da rotina"}`}
          className={cn(
            "h-5 flex-1 rounded-[4px]",
            !d.scheduled ? "bg-muted/50" : d.done ? "bg-success" : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}
