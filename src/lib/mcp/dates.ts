/** Pure date and schedule rules shared by the MCP tools (no I/O). */
export const TIME_ZONE = "America/Sao_Paulo";
const DAY_MS = 86_400_000;

export function todayISO(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isRealDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

export function addDaysISO(iso: string, n: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayOf(iso: string) {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y ?? 1970, m ?? 1, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

export type HabitSchedule = {
  days: number[];
  schedule_type: string;
  interval_days: number;
  anchor_date: string | null;
};

/** Same rule the app uses: weekdays, or every N days counted from the anchor date. */
export function habitScheduledOn(habit: HabitSchedule, iso: string) {
  if (habit.schedule_type === "interval") {
    const step = Math.max(1, Number(habit.interval_days) || 2);
    const anchor = habit.anchor_date ?? iso;
    if (iso < anchor) return false;
    return daysBetween(anchor, iso) % step === 0;
  }
  return habit.days.includes(weekdayOf(iso));
}

/** Consecutive scheduled days done, walking back from today; unscheduled days do not break it. */
export function currentStreak(habit: HabitSchedule, done: Set<string>, today: string) {
  if (done.size === 0) return 0;
  let first = today;
  for (const d of done) if (d < first) first = d;
  let streak = 0;
  for (let d = today; d >= first; d = addDaysISO(d, -1)) {
    if (!habitScheduledOn(habit, d)) continue;
    if (!done.has(d)) break;
    streak += 1;
  }
  return streak;
}

/** Does an event that starts on `date` with this repeat rule happen on `iso`? */
export function eventOccursOn(item: { date: string; repeat: string }, iso: string) {
  if (iso === item.date) return true;
  if (item.repeat === "none" || iso < item.date) return false;
  const diff = daysBetween(item.date, iso);
  if (item.repeat === "daily") return true;
  if (item.repeat === "alternate") return diff % 2 === 0;
  if (item.repeat === "weekly") return diff % 7 === 0;
  if (item.repeat === "monthly") return item.date.slice(8) === iso.slice(8);
  return false;
}
