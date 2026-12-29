import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signOut = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut } } }));

import { claimAccountCache, signOutAndClear } from "./account-cache";

const LIST = "lifehub-list-transactions-{}";
let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    get length() {
      return store.size;
    },
    key: (i: number) => [...store.keys()][i] ?? null,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  signOut.mockReset().mockResolvedValue({ error: null });
});

function fill() {
  for (const k of [LIST, "lifehub-profile-cache", "lifehub-photo-cache", "lifehub-wallpaper-cache"]) store.set(k, "x");
  store.set("lifehub-theme", "dark");
  store.set("lifehub-device-id", "d1");
  store.set("outro-app", "x");
}

describe("cópias locais da conta", () => {
  it("sair apaga os dados e mantém só preferências do aparelho", async () => {
    const qc = new QueryClient();
    claimAccountCache("a", qc);
    fill();
    qc.setQueryData(["transactions"], [1]);
    await signOutAndClear(qc);
    expect([...store.keys()].sort()).toEqual(["lifehub-device-id", "lifehub-theme", "outro-app"]);
    expect(qc.getQueryData(["transactions"])).toBeUndefined();
  });

  it("outra conta, ou cópias sem dono conhecido, começam limpas", () => {
    const qc = new QueryClient();
    fill();
    claimAccountCache("a", qc);
    expect(store.has(LIST)).toBe(false);
    fill();
    qc.setQueryData(["transactions"], [1]);
    claimAccountCache("b", qc);
    expect(store.has(LIST)).toBe(false);
    expect(qc.getQueryData(["transactions"])).toBeUndefined();
  });

  it("a mesma conta continua abrindo com as cópias prontas", () => {
    const qc = new QueryClient();
    claimAccountCache("a", qc);
    fill();
    claimAccountCache("a", qc);
    expect(store.has(LIST)).toBe(true);
  });

  it("se não conseguir sair, avisa e não apaga nada", async () => {
    const qc = new QueryClient();
    claimAccountCache("a", qc);
    fill();
    signOut.mockResolvedValue({ error: new Error("rede") });
    await expect(signOutAndClear(qc)).rejects.toThrow("Não foi possível sair");
    expect(store.has(LIST)).toBe(true);
  });
});
