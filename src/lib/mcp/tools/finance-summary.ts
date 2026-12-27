import { defineTool } from "@lovable.dev/mcp-js";
import { monthRange, todayISO } from "../dates";
import { caller, monthArg, reply, rows } from "../helpers";

export default defineTool({
  name: "finance_summary",
  title: "Resumo financeiro do mês",
  description: "Resumo de um mês (padrão: mês atual): total gasto, total recebido, saldo e totais por categoria.",
  inputSchema: { mes: monthArg.optional().describe("Mês no formato AAAA-MM. Padrão: mês atual.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (a, ctx) => {
    const { db } = caller(ctx);
    const mes = a.mes ?? todayISO().slice(0, 7);
    const { from, to } = monthRange(mes);
    const cents = { gasto: 0, recebido: 0 };
    const gastos = new Map<string, number>();
    const recebimentos = new Map<string, number>();
    let count = 0;
    for (let start = 0; ; start += 1000) {
      const page = rows(
        await db.from("transactions").select("id, type, amount, category").gte("date", from).lte("date", to).order("id").range(start, start + 999),
        "ler os lançamentos",
      );
      for (const t of page) {
        const c = Math.round(Number(t.amount) * 100);
        const income = t.type === "income";
        if (income) cents.recebido += c;
        else cents.gasto += c;
        const map = income ? recebimentos : gastos;
        map.set(t.category, (map.get(t.category) ?? 0) + c);
      }
      count += page.length;
      if (page.length < 1000) break;
    }
    const list = (m: Map<string, number>) =>
      [...m.entries()].sort((x, y) => y[1] - x[1]).map(([categoria, c]) => ({ categoria, total: c / 100 }));
    return reply({
      mes,
      total_gasto: cents.gasto / 100,
      total_recebido: cents.recebido / 100,
      saldo: (cents.recebido - cents.gasto) / 100,
      lancamentos: count,
      gastos_por_categoria: list(gastos),
      recebimentos_por_categoria: list(recebimentos),
    });
  },
});
