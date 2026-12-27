import { defineTool } from "@lovable.dev/mcp-js";
import { todayISO, weekdayOf } from "../dates";
import { caller, dateArg, hhmm, reply, rows, toCalorieEntry } from "../helpers";

export default defineTool({
  name: "get_diet_day",
  title: "Dieta de um dia",
  description: "Mostra as refeições do plano de dieta (feitas ou não) e as calorias registradas em um dia (padrão: hoje).",
  inputSchema: { data: dateArg.optional().describe("Data (AAAA-MM-DD). Padrão: hoje.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const date = a.data ?? todayISO();
    const [meals, logs, entries, day] = await Promise.all([
      db.from("meals").select("*").eq("archived", false).order("time"),
      db.from("meal_logs").select("meal_id").eq("date", date),
      db.from("calorie_entries").select("*").eq("date", date).order("time").order("created_at"),
      db.from("calorie_days").select("kcal_goal, tdee").eq("date", date).limit(1),
    ]);
    const doneMeals = new Set(rows(logs, "ler as refeições feitas").map((l) => l.meal_id));
    const items = rows(entries, "ler as calorias").map(toCalorieEntry);
    const sum = (tipo: string) => items.filter((i) => i.tipo === tipo).reduce((s, i) => s + i.calorias, 0);
    const meta = rows(day, "ler a meta do dia")[0];
    return reply({
      data: date,
      refeicoes_do_plano: rows(meals, "ler as refeições")
        .filter((m) => m.days.includes(weekdayOf(date)))
        .map((m) => ({ id: m.id, nome: m.name, horario: hhmm(m.time), calorias: m.kcal, feita: doneMeals.has(m.id) })),
      registros_de_calorias: items,
      calorias_consumidas: sum("refeicao"),
      calorias_exercicio: sum("exercicio"),
      meta_calorias: meta?.kcal_goal ?? null,
    });
  },
});
