import { useEffect, useState } from "react";
import { toast } from "sonner";

import { NAV, DEFAULT_TABS, LOCKED_MODULES, resolveTabs, visibleNav } from "@/components/layout/AppShell";
import { Surface } from "@/components/Surface";
import { SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";

const MAX_TABS = 4;

/** Which modules exist for this person, and which of them are tabs of the bottom bar. */
export function MenuSettings() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [tabs, setTabs] = useState<string[]>(DEFAULT_TABS);
  const [hidden, setHidden] = useState<string[]>([]);
  // By value: a background refresh of the account must not undo what is being chosen.
  const savedMenu = profile ? JSON.stringify([profile.modules, profile.hidden_modules]) : null;

  useEffect(() => {
    if (!savedMenu) return;
    const [modules, off] = JSON.parse(savedMenu) as [string[] | null, string[] | null];
    setTabs(resolveTabs(modules, off).map((n) => n.to));
    setHidden(off ?? []);
  }, [savedMenu]);

  const shown = visibleNav(hidden);
  const needed = Math.min(MAX_TABS, shown.length);
  const missing = needed - tabs.length;

  function toggleTab(to: string) {
    if (tabs.includes(to)) setTabs(tabs.filter((t) => t !== to));
    else if (tabs.length >= MAX_TABS) toast.error("Só cabem 4 abas. Remova uma antes.");
    else setTabs([...tabs, to]);
  }

  function toggleModule(to: string) {
    if (hidden.includes(to)) return setHidden(hidden.filter((h) => h !== to));
    setHidden([...hidden, to]);
    setTabs(tabs.filter((t) => t !== to));
  }

  return (
    <div className="space-y-8">
      <section>
        <SectionTitle action={<span className="num text-sm text-muted-foreground">{tabs.length}/{needed}</span>}>
          Abas da barra de baixo
        </SectionTitle>
        <Surface glass="liquid" className="px-4 py-4">
          <div className="flex flex-wrap gap-2">
            {shown.map((item) => {
              const place = tabs.indexOf(item.to);
              return (
                <Button
                  key={item.to}
                  type="button"
                  variant={place >= 0 ? "primary" : "outline"}
                  className="border"
                  aria-pressed={place >= 0}
                  onClick={() => toggleTab(item.to)}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Elas aparecem na ordem em que você escolhe.</p>
        </Surface>
      </section>

      <section>
        <SectionTitle>Módulos do app</SectionTitle>
        <Surface glass="liquid" className="px-4 py-1">
          <div className="divide-y divide-border">
            {NAV.filter((n) => !LOCKED_MODULES.includes(n.to)).map((item) => (
              <label key={item.to} className="flex min-h-13 cursor-pointer items-center gap-3 text-[15px]">
                <item.icon className="size-[18px] text-muted-foreground" />
                <span className="min-w-0 flex-1">{item.label}</span>
                <input
                  type="checkbox"
                  role="switch"
                  className="sheet-switch"
                  checked={!hidden.includes(item.to)}
                  onChange={() => toggleModule(item.to)}
                />
              </label>
            ))}
          </div>
        </Surface>
        <p className="mt-3 px-1 text-xs text-muted-foreground">
          Desligar só esconde do menu. Seus dados continuam salvos e voltam quando você ligar de novo.
        </p>
      </section>

      <div>
        <Button
          variant="primary"
          className="w-full"
          disabled={!profile || missing > 0 || update.isPending}
          onClick={async () => {
            try {
              await update.mutateAsync({ modules: tabs, hidden_modules: hidden });
              toast.success("Menu atualizado");
            } catch {
              /* the profile update says what went wrong */
            }
          }}
        >
          Salvar menu
        </Button>
        <p role="status" className={cn("mt-2 text-center text-xs text-muted-foreground", missing <= 0 && "hidden")}>
          Escolha mais {missing} {missing === 1 ? "aba" : "abas"} para salvar.
        </p>
      </div>
    </div>
  );
}
