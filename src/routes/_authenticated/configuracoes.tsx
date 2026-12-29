import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/integrations/supabase/client";
import { signOutAndClear } from "@/lib/account-cache";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, SectionTitle } from "@/components/ui-kit";
import { NAV, DEFAULT_TABS, LOCKED_MODULES, resolveTabs, visibleNav } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { ThemeColorPicker } from "@/components/ThemeColorPicker";
import { SiriSettings } from "@/components/SiriSettings";
import { BackgroundSettings } from "@/components/BackgroundSettings";
import { GlassOpacitySettings } from "@/components/GlassOpacitySettings";

import { Surface } from "@/components/Surface";
export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Cerebrum" },
      { name: "description", content: "Ajuste seu nome, tema e metas pessoais no Cerebrum." },
      { property: "og:title", content: "Configurações — Cerebrum" },
      { property: "og:description", content: "Preferências e metas do seu Cerebrum." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

const THEMES = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Escuro" },
  { value: "system", label: "Sistema" },
] as const;

function SettingsPage() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState("");
  const [workoutGoal, setWorkoutGoal] = useState("4");
  const [savingsGoal, setSavingsGoal] = useState("0");
  const [account, setAccount] = useState<string | null>(null);
  const [tabs, setTabs] = useState<string[]>(DEFAULT_TABS);
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? "");
    setWorkoutGoal(String(profile.weekly_workout_goal ?? 4));
    setSavingsGoal(String(profile.monthly_savings_goal ?? 0));
    setTabs(resolveTabs(profile.modules, profile.hidden_modules).map((n) => n.to));
    setHidden(profile.hidden_modules ?? []);
  }, [profile]);

  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAccount(data.user?.email ?? null));
  }, []);

  async function signOut() {
    try {
      await signOutAndClear(queryClient);
      // Full reload: also drops the photo, wallpaper and requests still in memory.
      window.location.replace("/auth");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Configurações" subtitle="Sua conta, preferências e metas." />

      <form
        
        onSubmit={async (e) => {
          e.preventDefault();
          await update.mutateAsync({
            name: name.trim(),
            weekly_workout_goal: Number(workoutGoal) || 0,
            monthly_savings_goal: Number(savingsGoal) || 0,
          });
          toast.success("Preferências salvas");
        }}
      >      <Surface className="space-y-4 px-4 py-5">
        <Field label="Seu nome">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
        </Field>
        <Field label="Meta de treinos por semana">
          <Input
            type="number"
            min={0}
            value={workoutGoal}
            onChange={(e) => setWorkoutGoal(e.target.value)}
          />
        </Field>
        <Field label="Meta de economia mensal (R$)">
          <Input
            type="number"
            min={0}
            step="0.01"
            value={savingsGoal}
            onChange={(e) => setSavingsGoal(e.target.value)}
          />
        </Field>
        <Button type="submit" disabled={update.isPending}>
          Salvar
        </Button>
      </Surface>
      </form>

      <section className="mt-8">
        <SectionTitle>Registros</SectionTitle>
        <Link to="/retroativo" className="block rounded-xl"><Surface className="px-4 py-4">
          <p className="text-sm font-medium">Marcar retroativo</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Terminou o dia depois da meia-noite? Marque hábitos e tarefas de dias anteriores e
            atualize o histórico de produtividade.
          </p>
        </Surface></Link>
      </section>

      <section className="mt-8">
        <SectionTitle>Abas do menu inferior</SectionTitle>
        <Surface className="px-4 py-4">
          <p className="text-xs text-muted-foreground">
            Escolha até 4 módulos para aparecerem como abas ({tabs.length}/4).
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {visibleNav(hidden).map((item) => {
              const selected = tabs.includes(item.to);
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    if (selected) setTabs(tabs.filter((t) => t !== item.to));
                    else if (tabs.length >= 4) toast.error("Só cabem 4 abas. Remova uma antes.");
                    else setTabs([...tabs, item.to]);
                  }}
                  className={cn(
                    "surface-plain flex items-center gap-2 px-3 py-2 text-sm",
                    selected && "border-primary text-primary",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
          <Button
            className="mt-4"
            disabled={tabs.length !== 4 || update.isPending}
            onClick={async () => {
              await update.mutateAsync({ modules: tabs });
              toast.success("Abas atualizadas");
            }}
          >
            Salvar abas
          </Button>
        </Surface>
      </section>

      <section className="mt-8">
        <SectionTitle>Módulos</SectionTitle>
        <Surface className="px-4 py-4">
          <p className="text-xs text-muted-foreground">
            Desative os módulos que não fazem sentido pra você. Eles somem do menu, mas seus dados
            continuam salvos e voltam se você reativar.
          </p>
          <div className="mt-3 divide-y divide-border">
            {NAV.filter((n) => !LOCKED_MODULES.includes(n.to)).map((item) => {
              const on = !hidden.includes(item.to);
              return (
                <label key={item.to} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    <item.icon className="size-4 text-muted-foreground" />
                    {item.label}
                  </span>
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--primary)]"
                    checked={on}
                    onChange={() =>
                      setHidden(on ? [...hidden, item.to] : hidden.filter((h) => h !== item.to))
                    }
                  />
                </label>
              );
            })}
          </div>
          <Button
            className="mt-4"
            disabled={update.isPending}
            onClick={async () => {
              const nextTabs = tabs.filter((t) => !hidden.includes(t));
              await update.mutateAsync({ hidden_modules: hidden, modules: nextTabs });
              setTabs(resolveTabs(nextTabs, hidden).map((n) => n.to));
              toast.success("Módulos atualizados");
            }}
          >
            Salvar módulos
          </Button>
        </Surface>
      </section>

      <section className="mt-8">
        <SectionTitle>Aparência</SectionTitle>
        <div className="flex gap-2">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTheme(t.value)}
              className={cn(
                "surface px-4 py-2 text-sm",
                theme === t.value && "border-primary text-primary",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <ThemeColorPicker />
        </div>
        <div className="mt-3">
          <BackgroundSettings />
        </div>
        <div className="mt-3">
          <GlassOpacitySettings />
        </div>
        <Link to="/hoje" search={{ textos: true }} className="mt-3 block rounded-xl"><Surface className="flex items-center gap-3 px-4 py-4">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Textos da aba Hoje</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              Toque em cada texto da tela para mudar o tamanho e arraste para mudar de lugar.
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Surface></Link>
      </section>

      <SiriSettings />

      <section className="mt-8">
        <SectionTitle>Conta</SectionTitle>
        <Surface className="px-4 py-4">
          <p className="text-sm">{account ?? "..."}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Seus dados ficam salvos na nuvem e acompanham você em qualquer dispositivo.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => void signOut()}>
            Sair da conta
          </Button>
        </Surface>
      </section>
    </>
  );
}
