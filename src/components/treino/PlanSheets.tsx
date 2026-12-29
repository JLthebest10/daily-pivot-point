import { useState } from "react";
import { Check, Target, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { currentUserId, db } from "@/lib/db";
import {
  DAY_NAMES,
  DAY_SHORT,
  LEVELS,
  WEEK,
  workoutNumber,
  type Plan,
  type PlanWorkout,
} from "@/lib/training-plans";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  FormSheet,
  SheetAction,
  SheetForm,
  SheetGroup,
  SheetInput,
  SheetName,
  SheetNote,
  SheetSegments,
} from "@/components/FormSheet";

export function Confirm({
  open,
  onOpenChange,
  title,
  text,
  action,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type Props<T> = { open: boolean; onOpenChange: (open: boolean) => void } & T;

/** Só uma ficha fica em uso por vez. */
async function putPlanInUse(id: string) {
  const on = await db.from("training_plans").update({ active: true }).eq("id", id);
  if (on.error) throw on.error;
  const off = await db
    .from("training_plans")
    .update({ active: false })
    .neq("id", id)
    .eq("active", true);
  if (off.error) throw off.error;
}

/** Os treinos são guardados, nunca apagados: as cargas dependem deles. */
async function deletePlan(plan: Plan, plans: Plan[], list: PlanWorkout[]) {
  const ids = list.map((w) => w.id);
  if (ids.length) {
    const { error } = await db.from("workouts").update({ archived: true }).in("id", ids);
    if (error) throw error;
  }
  const next = plans.find((p) => p.id !== plan.id);
  if (plan.active && next) await putPlanInUse(next.id);
  const { error } = await db.from("training_plans").delete().eq("id", plan.id);
  if (error) throw error;
}

/** Pergunta antes e exclui a ficha. `plan` fechado = nenhuma. */
export function RemovePlan({
  plan,
  plans,
  list,
  onClose,
}: {
  plan: Plan | undefined;
  plans: Plan[];
  list: PlanWorkout[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  async function remove() {
    try {
      await deletePlan(plan!, plans, list);
      toast.success("Ficha excluída. Suas cargas continuam guardadas.");
    } catch (e) {
      toast.error(`Não foi possível excluir. ${(e as Error).message}`);
    }
    for (const t of ["training_plans", "workouts"]) void qc.invalidateQueries({ queryKey: [t] });
  }
  return (
    <Confirm
      open={!!plan}
      onOpenChange={(open) => !open && onClose()}
      title={`Excluir “${plan?.name}”?`}
      text={REMOVE_TEXT}
      action="Excluir"
      onConfirm={() => void remove()}
    />
  );
}
const REMOVE_TEXT =
  "A ficha e os treinos dela saem da lista. Suas cargas e os exercícios da biblioteca continuam guardados.";

export function PlanSheet(
  props: Props<{
    plan?: Plan | undefined;
    plans: Plan[];
    /** Os treinos desta ficha. */
    list?: PlanWorkout[];
    onCreated?: (id: string) => void;
    onRemoved?: () => void;
  }>,
) {
  return (
    <FormSheet
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.plan ? "Editar ficha" : "Nova ficha"}
    >
      {props.open && <PlanForm key={props.plan?.id ?? "new"} {...props} />}
    </FormSheet>
  );
}

function PlanForm({
  plan,
  plans,
  list = [],
  onOpenChange,
  onCreated,
  onRemoved,
}: Parameters<typeof PlanSheet>[0]) {
  const qc = useQueryClient();
  const [name, setName] = useState(plan?.name ?? "");
  const [level, setLevel] = useState(String(plan?.level ?? 1));
  const [kind, setKind] = useState<Plan["kind"]>(plan?.kind ?? "week");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

  async function act(job: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await job();
      await Promise.all(
        ["training_plans", "workouts"].map((t) => qc.invalidateQueries({ queryKey: [t] })),
      );
      onOpenChange(false);
    } catch (e) {
      toast.error(`Não foi possível salvar. ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }
  const save = () =>
    act(async () => {
      const values = { name: name.trim(), level: Number(level), kind };
      if (plan) {
        const { error } = await db.from("training_plans").update(values).eq("id", plan.id);
        if (error) throw error;
        return;
      }
      const { data, error } = await db
        .from("training_plans")
        .insert({ ...values, active: plans.length === 0, user_id: await currentUserId() })
        .select("id")
        .single();
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["training_plans"] });
      onCreated?.(data.id as string);
    });
  const remove = () =>
    act(async () => {
      await deletePlan(plan!, plans, list);
      onRemoved?.();
      toast.success("Ficha excluída. Suas cargas continuam guardadas.");
    });

  return (
    <SheetForm
      saving={busy}
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) void save();
      }}
    >
      <SheetName
        label="Nome da ficha"
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <SheetGroup>
        <span className="sheet-caption">Dificuldade</span>
        <SheetSegments
          label="Dificuldade"
          value={level}
          options={LEVELS.map((l, i) => [String(i), l] as const)}
          onChange={setLevel}
        />
      </SheetGroup>
      <SheetGroup>
        <span className="sheet-caption">Como os treinos são organizados</span>
        <SheetSegments
          label="Como os treinos são organizados"
          value={kind}
          options={[
            ["week", "Dia da semana"],
            ["number", "Numérico"],
          ]}
          onChange={setKind}
        />
      </SheetGroup>
      <SheetNote>
        Dia da semana: segunda, terça, quarta. Numérico: treino 1, treino 2, treino 3.
      </SheetNote>
      {plan && (
        <SheetGroup>
          {!plan.active && plans.length > 1 && (
            <SheetAction icon={Check} onClick={() => void act(() => putPlanInUse(plan.id))}>
              Usar esta ficha agora
            </SheetAction>
          )}
          <SheetAction icon={Trash2} danger onClick={() => setAsking(true)}>
            Excluir ficha
          </SheetAction>
        </SheetGroup>
      )}
      <Confirm
        open={asking}
        onOpenChange={setAsking}
        title={`Excluir “${plan?.name}”?`}
        text={REMOVE_TEXT}
        action="Excluir"
        onConfirm={() => void remove()}
      />
    </SheetForm>
  );
}

export function WorkoutSheet(
  props: Props<{
    plan: Plan;
    /** Os treinos desta ficha. */
    list: PlanWorkout[];
    workout?: PlanWorkout | undefined;
    onCreated?: (id: string) => void;
    onRemoved?: () => void;
  }>,
) {
  return (
    <FormSheet
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.workout ? "Editar treino" : "Adicionar treino"}
    >
      {props.open && <WorkoutForm key={props.workout?.id ?? "new"} {...props} />}
    </FormSheet>
  );
}

function WorkoutForm({
  plan,
  list,
  workout,
  onOpenChange,
  onCreated,
  onRemoved,
}: Parameters<typeof WorkoutSheet>[0]) {
  const qc = useQueryClient();
  const taken = list.filter((w) => w.id !== workout?.id).flatMap((w) => w.weekdays);
  const free = WEEK.find((d) => !taken.includes(d));
  const [name, setName] = useState(workout?.name ?? "");
  const [focus, setFocus] = useState(workout?.focus ?? "");
  const [days, setDays] = useState<number[]>(
    workout?.weekdays ?? (free === undefined ? [] : [free]),
  );
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);

  async function save(values: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      if (workout) {
        const { error } = await db.from("workouts").update(values).eq("id", workout.id);
        if (error) throw error;
      } else {
        const { data, error } = await db
          .from("workouts")
          .insert({
            ...values,
            plan_id: plan.id,
            order_index: Math.max(0, ...list.map((w) => w.order_index)) + 1,
            user_id: await currentUserId(),
          })
          .select("id")
          .single();
        if (error) throw error;
        onCreated?.(data.id as string);
      }
      await qc.invalidateQueries({ queryKey: ["workouts"] });
      if (values.archived) {
        onRemoved?.();
        toast.success("Treino excluído. Suas cargas continuam guardadas.");
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(`Não foi possível salvar. ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SheetForm
      saving={busy}
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim())
          void save({
            name: name.trim(),
            focus: focus.trim() || null,
            ...(plan.kind === "week" ? { weekdays: days } : {}),
          });
      }}
    >
      <SheetGroup>
        {plan.kind === "week" ? (
          <>
            <span className="sheet-caption">Dia da semana</span>
            <div className="sheet-days tr-days" role="group" aria-label="Dia da semana">
              {WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={DAY_NAMES[d]}
                  aria-pressed={days.includes(d)}
                  disabled={taken.includes(d) && !days.includes(d)}
                  onClick={() =>
                    setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])
                  }
                >
                  {DAY_SHORT[d]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="py-4 text-xl font-semibold">
            Treino {workout ? workoutNumber(list, workout) : list.length + 1}
          </p>
        )}
      </SheetGroup>
      <SheetGroup>
        <input
          className="sheet-name"
          aria-label="Nome do treino"
          placeholder="Costas e bíceps"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        {workout?.focus && (
          <SheetInput
            icon={Target}
            label="Foco"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
          />
        )}
      </SheetGroup>
      {workout ? (
        <SheetGroup>
          <SheetAction icon={Trash2} danger onClick={() => setAsking(true)}>
            Excluir treino
          </SheetAction>
        </SheetGroup>
      ) : (
        <SheetNote>
          {plan.kind === "week" ? "Repete o mesmo treino na semana? Marque mais de um dia. " : ""}
          Depois de salvar, você coloca os exercícios.
        </SheetNote>
      )}
      <Confirm
        open={asking}
        onOpenChange={setAsking}
        title={`Excluir “${workout?.name}”?`}
        text="O treino sai da ficha. Suas cargas e os exercícios da biblioteca continuam guardados."
        action="Excluir"
        onConfirm={() => void save({ archived: true })}
      />
    </SheetForm>
  );
}
