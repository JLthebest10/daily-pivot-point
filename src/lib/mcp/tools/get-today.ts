import { defineTool } from "@lovable.dev/mcp-js";
import { currentStreak, eventOccursOn, habitScheduledOn, todayISO, weekdayOf } from "../dates";
import { caller, completionsByHabit, hhmm, reply, rows, toSession, toTask, toTx, workoutNames } from "../helpers";

export default defineTool({
  name: "get_today",
  title: "Visão do dia",
  description:
    "Resumo único de hoje: tarefas do dia e atrasadas, compromissos, hábitos e seu estado, treino do dia, gastos de hoje e o percentual de produtividade. Comece por aqui.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_a, ctx) => {
    const { db } = caller(ctx);
    const today = todayISO();
    const [tasksRes, overdueRes, habitsRes, eventsRes, sessionsRes, txRes, exclRes, done, workouts] = await Promise.all([
      db.from("tasks").select("*").eq("due_date", today).order("due_time", { nullsFirst: false }).order("id"),
      db.from("tasks").select("*").lt("due_date", today).eq("done", false).order("due_date").limit(100),
      db.from("habits").select("*").eq("archived", false).order("time", { nullsFirst: false }).order("name"),
      db.from("events").select("id, title, date, start_time, location, category, repeat, importance").lte("date", today).order("start_time"),
      db.from("workout_sessions").select("*").eq("date", today).order("created_at"),
      db.from("transactions").select("*").eq("date", today).eq("type", "expense").order("created_at"),
      db.from("daily_item_exclusions").select("item_id").eq("date", today),
      completionsByHabit(db),
      workoutNames(db),
    ]);
    // Items the user removed from this specific day in the app do not count.
    const excluded = new Set(rows(exclRes, "ler os itens removidos do dia").map((e) => e.item_id));
    const tasks = rows(tasksRes, "ler as tarefas de hoje").filter((t) => !excluded.has(t.id));
    const habits = rows(habitsRes, "ler os hábitos")
      .filter((h) => habitScheduledOn(h, today) && !excluded.has(h.id))
      .map((h) => {
        const set = done.get(h.id) ?? new Set<string>();
        return { id: h.id, nome: h.name, icone: h.icon, horario: hhmm(h.time), feito: set.has(today), sequencia_atual: currentStreak(h, set, today) };
      });
    const sessions = rows(sessionsRes, "ler o treino de hoje");
    const dueWorkouts = workouts.list.filter((w) => w.weekdays.includes(weekdayOf(today)));
    const gastos = rows(txRes, "ler os gastos de hoje").map(toTx);
    const totalItems = tasks.length + habits.length;
    const doneItems = tasks.filter((t) => t.done).length + habits.filter((h) => h.feito).length;
    return reply({
      data: today,
      resumo: {
        tarefas_pendentes: tasks.filter((t) => !t.done).length,
        tarefas_concluidas: tasks.filter((t) => t.done).length,
        tarefas_atrasadas: rows(overdueRes, "ler as tarefas atrasadas").length,
        habitos_feitos: habits.filter((h) => h.feito).length,
        habitos_total: habits.length,
        produtividade_pct: totalItems ? Math.round((doneItems / totalItems) * 100) : 0,
        treino_feito: sessions.some((s) => s.finished_at),
        total_gasto_hoje: Math.round(gastos.reduce((s, g) => s + g.valor * 100, 0)) / 100,
      },
      tarefas_pendentes: tasks.filter((t) => !t.done).map(toTask),
      tarefas_concluidas: tasks.filter((t) => t.done).map(toTask),
      tarefas_atrasadas: rows(overdueRes, "ler as tarefas atrasadas").map(toTask),
      compromissos: rows(eventsRes, "ler os compromissos")
        .filter((e) => eventOccursOn(e, today))
        .map((e) => ({ id: e.id, titulo: e.title, horario: e.start_time, local: e.location, categoria: e.category, importancia: e.importance })),
      habitos: habits,
      treino: {
        programados: dueWorkouts.map((w) => ({ id: w.id, nome: w.name, foco: w.focus })),
        registrados: sessions.map((s) => toSession(s, workouts.names)),
      },
      gastos_hoje: gastos,
    });
  },
});
