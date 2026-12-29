import { Check } from "lucide-react";
import {
  DAY_NAMES,
  WEEK,
  frequencyText,
  nextWorkout,
  sortDays,
  timesThisWeek,
  type Plan,
  type PlanWorkout,
} from "@/lib/training-plans";
import type { Session } from "@/lib/training";
import { cn } from "@/lib/utils";

/** A semana da ficha: dias com treino, o que já foi feito e onde a pessoa está. */
export function Frequency({
  plan,
  list,
  sessions,
}: {
  plan: Plan;
  list: PlanWorkout[];
  sessions: Session[];
}) {
  const today = new Date().getDay();
  const next = nextWorkout(plan, list, sessions);
  const done = new Set(
    list.flatMap((w) => {
      const times = timesThisWeek(w, sessions);
      return plan.kind === "week"
        ? sortDays(w.weekdays).slice(0, times).map(String)
        : times
          ? [w.id]
          : [];
    }),
  );
  const spots =
    plan.kind === "week"
      ? WEEK.map((d) => ({
          key: String(d),
          label: DAY_NAMES[d]![0]!,
          has: list.some((w) => w.weekdays.includes(d)),
          now: d === today,
        }))
      : list.map((w, i) => ({
          key: w.id,
          label: String(i + 1),
          has: true,
          now: w.id === next?.id,
        }));
  return (
    <div className="tr-week" role="img" aria-label={`Frequência: ${frequencyText(plan, list)}`}>
      {spots.map((s) => (
        <div key={s.key} className={cn(s.has && "has", done.has(s.key) && "done", s.now && "now")}>
          <i>{done.has(s.key) ? <Check /> : plan.kind === "number" ? s.label : null}</i>
          {plan.kind === "week" && <span>{s.label}</span>}
        </div>
      ))}
    </div>
  );
}
