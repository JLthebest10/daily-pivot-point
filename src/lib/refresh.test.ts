import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { refreshAll, sharedTaskIds } from "./refresh";

describe("tarefas compartilhadas acompanhadas", () => {
  it("junta as listas sem repetir e ignora as não compartilhadas", () => {
    const shared = { id: "b", shared_with_email: "x@y.com", updated_at: "2026-01-02" };
    expect(sharedTaskIds([[shared, { id: "a" }], undefined, [shared, { id: "a2", shared_with_email: "z@y.com" }]])).toEqual(["a2", "b"]);
  });
  it("fica com as mais recentes quando são muitas", () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ id: `t${i}`, shared_with_email: "x@y.com", updated_at: `2026-01-0${i + 1}` }));
    expect(sharedTaskIds([rows], 2)).toEqual(["t3", "t4"]);
  });
});

describe("puxar para atualizar", () => {
  afterEach(() => vi.unstubAllGlobals());
  const watch = (qc: QueryClient, key: string, queryFn: () => Promise<unknown>) =>
    new QueryObserver(qc, { queryKey: [key], queryFn, retry: false, staleTime: Infinity, initialData: 0 }).subscribe(() => {});

  it("busca os dados da tela de novo, mas não as fotos", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("window", globalThis);
    const qc = new QueryClient();
    const tasks = vi.fn(async () => 1);
    const photo = vi.fn(async () => 1);
    const stop = [watch(qc, "tasks", tasks), watch(qc, "profile-photo", photo)];
    expect(await refreshAll(qc)).toBe(true);
    expect(tasks).toHaveBeenCalledTimes(1);
    expect(photo).not.toHaveBeenCalled();
    stop.forEach((s) => s());
  });
  it("avisa quando não conseguiu", async () => {
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("navigator", { onLine: true });
    const qc = new QueryClient();
    const stop = watch(qc, "tasks", async () => { throw new Error("sem rede"); });
    expect(await refreshAll(qc)).toBe(false);
    vi.stubGlobal("navigator", { onLine: false });
    expect(await refreshAll(qc)).toBe(false);
    stop();
  });
});
