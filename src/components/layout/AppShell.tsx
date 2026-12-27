import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Cog,
  CreditCard,
  Dumbbell,
  Flag,
  LayoutGrid,
  ListTodo,
  Salad,
  LogOut,
  Search,
  Sun,
  Moon,
  Wallet,
  Store,
  ShoppingCart,
  Users,
  Backpack,
  Layers,
  Guitar,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  applyBackgroundColor,
  applyPrimaryColor,
  cacheBackgroundColor,
  cachePrimaryColor,
  cachedBackgroundColor,
  cachedPrimaryColor,
} from "@/lib/theme-color";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GlobalSearch } from "@/components/GlobalSearch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export const NAV = [
  { to: "/hoje", label: "Hoje", icon: LayoutGrid },
  { to: "/habitos", label: "Hábitos", icon: CheckCircle2 },
  { to: "/treino", label: "Treino", icon: Dumbbell },
  { to: "/financas", label: "Finanças", icon: Wallet },
  { to: "/dieta", label: "Dieta", icon: Salad },
  { to: "/calendario", label: "Calendário", icon: CalendarDays },
  { to: "/tarefas", label: "Tarefas", icon: ListTodo },
  { to: "/metas", label: "Metas", icon: Flag },
  { to: "/comprar", label: "Comprar", icon: ShoppingCart },
  { to: "/bolsa", label: "Minha Bolsa", icon: Backpack },
  { to: "/flashcards", label: "Flashcards", icon: Layers },
  { to: "/violao", label: "Violão", icon: Guitar },
  { to: "/cartao", label: "Cartão Cinza", icon: CreditCard },
  { to: "/alunos", label: "Alunos", icon: Users },
  { to: "/lojinha", label: "Lojinha", icon: Store },
  { to: "/insights", label: "Insights", icon: BarChart3 },
  { to: "/configuracoes", label: "Configurações", icon: Cog },
] as const;

export const LOCKED_MODULES = ["/hoje", "/configuracoes"];

export function visibleNav(hidden?: string[] | null) {
  const h = (hidden ?? []).filter((m) => !LOCKED_MODULES.includes(m));
  return NAV.filter((n) => !h.includes(n.to));
}

export const DEFAULT_TABS = ["/hoje", "/habitos", "/treino", "/calendario"];

export function resolveTabs(modules?: string[] | null, hidden?: string[] | null) {
  const nav = visibleNav(hidden);
  const valid = (modules ?? []).filter((m) => nav.some((n) => n.to === m)).slice(0, 4);
  const list = valid.length ? valid : DEFAULT_TABS.filter((m) => nav.some((n) => n.to === m));
  return nav.filter((n) => list.includes(n.to)).sort(
    (a, b) => list.indexOf(a.to) - list.indexOf(b.to),
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile } = useProfile();
  const { theme, setTheme } = useTheme();
  // Apply cached color instantly, then the saved profile color once loaded.
  useEffect(() => {
    applyPrimaryColor(cachedPrimaryColor());
    applyBackgroundColor(cachedBackgroundColor());
  }, []);
  useEffect(() => {
    if (profile === undefined) return;
    const c = profile?.primary_color ?? null;
    applyPrimaryColor(c);
    cachePrimaryColor(c);
    const bg = profile?.background_color ?? null;
    applyBackgroundColor(bg);
    cacheBackgroundColor(bg);
  }, [profile]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mobileNav = resolveTabs(profile?.modules, profile?.hidden_modules);
  const nav = visibleNav(profile?.hidden_modules);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen">
      <aside className="glass fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border px-3 py-6 lg:flex">
        <div className="px-3">
          <p className="text-base font-semibold tracking-tight">Life Hub</p>
          <p className="truncate text-xs text-muted-foreground">{profile?.name || "..."}</p>
        </div>

        <button
          onClick={() => setSearchOpen(true)}
          className="mt-6 flex items-center gap-2 rounded-lg border border-sidebar-border bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent"
        >
          <Search className="size-4" /> Buscar
        </button>

        <nav className="mt-4 flex-1 space-y-0.5">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive(item.to)
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 px-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Sair da conta" onClick={() => void signOut()}>
            <LogOut className="size-4" />
          </Button>
        </div>
      </aside>

      <header className="glass sticky top-0 z-30 flex items-center justify-between border-b border-border px-5 py-3 lg:hidden">
        <p className="text-sm font-semibold tracking-tight">Life Hub</p>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <Search className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Sair da conta" onClick={() => void signOut()}>
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      <main className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-60">
        <div className="mx-auto w-full max-w-4xl px-5 py-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      <nav aria-label="Abas principais" className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-full p-1.5 lg:hidden">
        {mobileNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex min-w-0 flex-col items-center gap-1 rounded-full border border-transparent py-2.5 text-[11px] transition-colors",
              isActive(item.to) ? "glass-active font-semibold text-foreground" : "text-muted-foreground hover:bg-accent",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger className="flex min-w-0 flex-col items-center gap-1 rounded-full py-2.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent">
            <LayoutGrid className="size-5" />
            Mais
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl">
            <SheetHeader>
              <SheetTitle>Mais módulos</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-3 gap-2 px-4 pb-8">
              {nav.filter((item) => !mobileNav.some((m) => m.to === item.to)).map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className="surface flex flex-col items-center gap-2 px-2 py-4 text-xs"
                >
                  <item.icon className="size-5 text-primary" />
                  {item.label}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </nav>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
