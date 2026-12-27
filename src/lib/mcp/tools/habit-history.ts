import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { addDaysISO, currentStreak, daysBetween, habitScheduledOn, todayISO } from "../dates";
import { caller, completionsByHabit, dateArg, idArg, one, reply } from "../helpers";

export default defineTool({
  name: "habit_history",
  title: "Histórico de um hábito",
  description:
    "Mostra, dia a dia, se um hábito estava programado e se foi feito em um período (padrão: últimos 30 dias), com a taxa de conclusão.",
  inputSchema: {
    habito_id: idArg.describe("Id do hábito (veja list_habits)."),
    de: dateArg.optional().describe("Início (AAAA-MM-DD). Padrão: 29 dias antes do fim."),
    ate: dateArg.optional().describe("Fim (AAAA-MM-DD). Padrão: hoje."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const today = todayISO();
    const to = a.ate ?? today;
    const from = a.de ?? addDaysISO(to, -29);
    if (from > to) throw new ToolError("O início do período deve ser anterior ou igual ao fim.");
    if (daysBetween(from, to) > 366) throw new ToolError("O período máximo é de 366 dias.");
    const habit = one(await db.from("habits").select("*").eq("id", a.habito_id).maybeSingle(), "ler o hábito", "Hábito");
    const done = (await completionsByHabit(db, habit.id)).get(habit.id) ?? new Set<string>();
    const dias: { data: string; programado: boolean; feito: boolean }[] = [];
    for (let d = from; d <= to; d = addDaysISO(d, 1)) {
      const programado = habitScheduledOn(habit, d);
      const feito = done.has(d);
      if (programado || feito) dias.push({ data: d, programado, feito });
    }
    const due = dias.filter((d) => d.programado && d.data <= today);
    const feitos = due.filter((d) => d.feito).length;
    return reply({
      habito: { id: habit.id, nome: habit.name },
      periodo: { de: from, ate: to },
      dias_programados: due.length,
      dias_feitos: feitos,
      taxa_pct: due.length ? Math.round((feitos / due.length) * 100) : 0,
      sequencia_atual: currentStreak(habit, done, today),
      dias,
    });
  },
});
