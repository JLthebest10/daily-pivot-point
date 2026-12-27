import { defineTool } from "@lovable.dev/mcp-js";
import { currentStreak, habitScheduledOn, todayISO } from "../dates";
import { caller, completionsByHabit, hhmm, reply, rows } from "../helpers";

export default defineTool({
  name: "list_habits",
  title: "Listar hábitos",
  description:
    "Lista os hábitos ativos com o estado de hoje (feito ou não), se está programado para hoje e a sequência atual de dias.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_a, ctx) => {
    const { db } = caller(ctx);
    const today = todayISO();
    const habits = rows(await db.from("habits").select("*").eq("archived", false).order("name"), "listar os hábitos");
    const done = await completionsByHabit(db);
    return reply({
      data: today,
      habitos: habits.map((h) => {
        const set = done.get(h.id) ?? new Set<string>();
        return {
          id: h.id,
          nome: h.name,
          icone: h.icon,
          categoria: h.category,
          horario: hhmm(h.time),
          programado_hoje: habitScheduledOn(h, today),
          feito_hoje: set.has(today),
          sequencia_atual: currentStreak(h, set, today),
        };
      }),
    });
  },
});
