import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ProfilePhoto } from "@/components/ProfilePhoto";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";

export function ProfileSettings() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState("");
  const [workoutGoal, setWorkoutGoal] = useState("4");
  const [savingsGoal, setSavingsGoal] = useState("0");
  const saved = {
    name: profile?.name ?? "",
    workouts: String(profile?.weekly_workout_goal ?? 4),
    savings: String(profile?.monthly_savings_goal ?? 0),
  };

  useEffect(() => setName(saved.name), [saved.name]);
  useEffect(() => setWorkoutGoal(saved.workouts), [saved.workouts]);
  useEffect(() => setSavingsGoal(saved.savings), [saved.savings]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await update.mutateAsync({
            name: name.trim(),
            weekly_workout_goal: Number(workoutGoal) || 0,
            monthly_savings_goal: Number(savingsGoal) || 0,
          });
          toast.success("Perfil salvo");
        } catch {
          /* the profile update says what went wrong */
        }
      }}
    >
      <Surface glass="liquid" className="space-y-5 px-4 py-5">
        <div className="flex flex-col items-center gap-2">
          <ProfilePhoto />
          <p className="text-xs text-muted-foreground">Toque na foto para trocar</p>
        </div>
        <Field label="Seu nome">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
        </Field>
        <Field label="Meta de treinos por semana">
          <Input type="number" inputMode="numeric" min={0} value={workoutGoal} onChange={(e) => setWorkoutGoal(e.target.value)} />
        </Field>
        <Field label="Meta de economia mensal (R$)">
          <Input type="number" inputMode="decimal" min={0} step="0.01" value={savingsGoal} onChange={(e) => setSavingsGoal(e.target.value)} />
        </Field>
        <Button type="submit" variant="primary" className="w-full" disabled={!profile || update.isPending}>
          Salvar
        </Button>
      </Surface>
    </form>
  );
}
