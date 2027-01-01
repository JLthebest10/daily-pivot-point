import { useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  ListTodo,
  Salad,
  Search,
  ShoppingCart,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { FormSheet, SheetGroup } from "@/components/FormSheet";
import { useList } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { searchKeys } from "@/lib/search-keys";
import { normalizeName } from "@/lib/training";

type Result = { id: string; label: string; detail?: string | undefined; to: string };
type Group = { name: string; icon: LucideIcon; results: Result[] };

/** Before typing, a taste of each subject; while typing, enough to find it without a slow list. */
const SHOWN_BEFORE_TYPING = 3;
const SHOWN_PER_GROUP = 20;

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Buscar" closeLabel="Fechar">
      <SearchBody onChosen={() => onOpenChange(false)} />
    </FormSheet>
  );
}

function useGroups(): Group[] {
  const habits = useList<{ id: string; name: string }>("habits").data ?? [];
  const workouts =
    useList<{ id: string; name: string }>("workouts", { eq: { archived: false } }).data ?? [];
  const exercises =
    useList<{ id: string; name: string; workout_id: string }>("exercises", {
      eq: { archived: false },
    }).data ?? [];
  const tasks =
    useList<{ id: string; title: string; done: boolean; due_date: string | null }>("tasks").data ??
    [];
  const events = useList<{ id: string; title: string; date: string }>("events").data ?? [];
  const meals = useList<{ id: string; name: string }>("meals").data ?? [];
  const purchases = useList<{ id: string; product: string }>("purchases").data ?? [];
  const transactions =
    useList<{ id: string; description: string | null; category: string; date: string }>(
      "transactions",
    ).data ?? [];

  const workoutName = new Map(workouts.map((w) => [w.id, w.name]));
  const newest = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date);
  return [
    {
      name: "Tarefas",
      icon: ListTodo,
      results: [...tasks]
        .sort((a, b) => Number(a.done) - Number(b.done))
        .map((t) => ({
          id: t.id,
          label: t.title,
          detail: t.done ? "Concluída" : t.due_date ? shortDate(t.due_date) : undefined,
          to: "/tarefas",
        })),
    },
    {
      name: "Hábitos",
      icon: CheckCircle2,
      results: habits.map((h) => ({ id: h.id, label: h.name, to: `/habitos/${h.id}` })),
    },
    {
      name: "Eventos",
      icon: CalendarDays,
      results: [...events].sort(newest).map((e) => ({
        id: e.id,
        label: e.title,
        detail: shortDate(e.date),
        to: "/calendario",
      })),
    },
    {
      name: "Treinos",
      icon: Dumbbell,
      results: workouts.map((w) => ({ id: w.id, label: w.name, to: `/treino/${w.id}` })),
    },
    {
      name: "Exercícios",
      icon: Dumbbell,
      results: exercises
        .filter((e) => workoutName.has(e.workout_id))
        .map((e) => ({
          id: e.id,
          label: e.name,
          detail: workoutName.get(e.workout_id),
          to: `/treino/${e.workout_id}`,
        })),
    },
    {
      name: "Dieta",
      icon: Salad,
      results: meals.map((m) => ({ id: m.id, label: m.name, to: "/dieta" })),
    },
    {
      name: "Compras",
      icon: ShoppingCart,
      results: purchases.map((p) => ({ id: p.id, label: p.product, to: "/financas" })),
    },
    {
      name: "Transações",
      icon: Wallet,
      results: [...transactions].sort(newest).map((t) => ({
        id: t.id,
        label: t.description || t.category,
        detail: shortDate(t.date),
        to: "/financas",
      })),
    },
  ];
}

function SearchBody({ onChosen }: { onChosen: () => void }) {
  const navigate = useNavigate();
  const all = useGroups();
  const [q, setQ] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const wanted = normalizeName(q);
  const limit = wanted ? SHOWN_PER_GROUP : SHOWN_BEFORE_TYPING;
  const groups = all
    .map((g) => {
      const found = wanted
        ? g.results.filter((r) => normalizeName(`${r.label} ${g.name}`).includes(wanted))
        : g.results;
      return { ...g, results: found.slice(0, limit), more: Math.max(0, found.length - limit) };
    })
    .filter((g) => g.results.length > 0);

  function choose(result: Result) {
    onChosen();
    void navigate({ to: result.to });
  }

  /** On a computer: arrows walk through the results, Enter in the field opens the first one. */
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const stops = [
      field.current,
      ...(body.current?.querySelectorAll<HTMLElement>(".search-result") ?? []),
    ];
    const next = stops.indexOf(document.activeElement as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1);
    event.preventDefault();
    stops[Math.min(Math.max(next, 0), stops.length - 1)]?.focus();
  }

  return (
    <div
      ref={body}
      className="search-body"
      onKeyDown={onKeyDown}
      // Scrolling the results puts the phone's keyboard away, so none stay hidden behind it.
      onTouchMove={() => document.activeElement === field.current && field.current?.blur()}
    >
      <div className="search-field">
        <SheetGroup>
          <div className="sheet-row">
            <Search aria-hidden="true" />
            <input
              ref={field}
              type="search"
              enterKeyHint={searchKeys.enterKeyHint}
              onKeyDown={(event) => {
                const first = groups[0]?.results[0];
                const typing = event.nativeEvent.isComposing;
                if (event.key === "Enter" && !typing && wanted && first && matchMedia("(pointer: fine)").matches) {
                  event.preventDefault();
                  choose(first);
                } else searchKeys.onKeyDown(event);
              }}
              autoComplete="off"
              autoCorrect="off"
              aria-label="Buscar em tudo"
              placeholder="Buscar em tudo"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q && (
              <button
                type="button"
                className="search-clear"
                aria-label="Limpar busca"
                onClick={() => {
                  setQ("");
                  field.current?.focus();
                }}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
        </SheetGroup>
      </div>
      {groups.length === 0 && (
        <p className="sheet-note" role="status">
          {wanted ? `Nada encontrado para “${q.trim()}”.` : "O que você criar no app aparece aqui."}
        </p>
      )}
      {groups.map(({ name, icon: Icon, results, more }) => (
        <section key={name} aria-label={name}>
          <h3 className="sheet-heading">{name}</h3>
          <SheetGroup>
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                className="sheet-action search-result"
                onClick={() => choose(r)}
              >
                <Icon aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                {r.detail && <span className="search-detail">{r.detail}</span>}
              </button>
            ))}
          </SheetGroup>
          {wanted && more > 0 && (
            <p className="sheet-note pt-2">
              Mais {more} {more === 1 ? "resultado" : "resultados"}. Escreva mais para achar.
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
