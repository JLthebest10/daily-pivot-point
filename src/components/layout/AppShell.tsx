import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Cog,
  CreditCard,
  Dumbbell,
  Flag,
  House,
  Ellipsis,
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
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  applyBackgroundColor,
  applyGlassOpacity,
  applyPrimaryColor,
  cacheBackgroundColor,
  cachePrimaryColor,
  cachedBackgroundColor,
  cachedPrimaryColor,
  colorForTheme,
  isDarkTheme,
} from "@/lib/theme-color";
import { normalizeBackground } from "@/lib/background";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchList } from "@/lib/db";
import { CradleBar } from "@/components/layout/CradleBar";
import { PullToRefresh } from "@/components/layout/PullToRefresh";
import { useModuleWave } from "@/hooks/use-module-wave";
import { useSharedTaskSync } from "@/hooks/use-shared-task-sync";
import { CEREBRUM_LOGO } from "@/lib/cerebrum-logo";
import { signOutAndClear } from "@/lib/account-cache";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { applyHomeLayout } from "@/lib/home-layout";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PersonalBackground } from "@/components/PersonalBackground";
import { GlobalSearch } from "@/components/GlobalSearch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export const NAV = [
  { to: "/hoje", label: "Hoje", icon: House },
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

/** On a very slow module, the bar stops waiting for the screen after this long. */
const BAR_PATIENCE_MS = 250;

/** The path the bottom bar points at: it changes together with the screen, so both move as one. */
function useBarPath(pathname: string) {
  const shown = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  const [late, setLate] = useState<string | null>(null);
  useEffect(() => {
    if (shown === pathname) return;
    const timer = window.setTimeout(() => setLate(pathname), BAR_PATIENCE_MS);
    return () => {
      window.clearTimeout(timer);
      setLate(null);
    };
  }, [shown, pathname]);
  return late === pathname ? pathname : shown;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile } = useProfile();
  const { dark, setTheme } = useTheme();
  const photo = normalizeBackground(profile?.background_settings).kind === "image";
  const systemDark = photo ? null : dark;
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
    const bg = colorForTheme(profile?.background_color, isDarkTheme(), photo);
    applyBackgroundColor(bg);
    cacheBackgroundColor(bg);
    applyGlassOpacity(profile?.glass_opacity);
  }, [profile, photo, systemDark]);
  // Before the first paint, so the texts of Hoje do not jump on a cold open.
  useLayoutEffect(() => applyHomeLayout(profile?.home_layout), [profile?.home_layout]);
  // Warm the tab modules' data while idle, so switching tabs is instant.
  useEffect(() => {
    const warm = () => {
      prefetchList(queryClient, "tasks", { order: { column: "created_at", ascending: false } });
      prefetchList(queryClient, "tasks", { order: { column: "due_date" } });
      prefetchList(queryClient, "events", { order: { column: "date" } });
      prefetchList(queryClient, "workouts", { order: { column: "created_at" } });
      prefetchList(queryClient, "exercises");
      prefetchList(queryClient, "habits", { eq: { archived: false } });
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(warm, { timeout: 2000 }) : window.setTimeout(warm, 800);
    return () => { if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const queryClient = useQueryClient();
  const mobileNav = resolveTabs(profile?.modules, profile?.hidden_modules);
  const nav = visibleNav(profile?.hidden_modules);
  const mainRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const barPath = useBarPath(pathname);
  const tabOf = (path: string) => mobileNav.findIndex((item) => path === item.to || path.startsWith(item.to + "/"));
  // A module picked in "Mais" keeps the ball there while it opens.
  const tabIndex = tabOf(pathname) < 0 ? -1 : tabOf(barPath);
  const activeIndex = moreOpen || tabIndex < 0 ? mobileNav.length : tabIndex;
  useModuleWave(mainRef, [...new Set([...mobileNav, ...nav].map((item) => item.to))]);
  useSharedTaskSync();

  async function signOut() {
    try {
      await signOutAndClear(queryClient);
      // Full reload: also drops the photo, wallpaper and requests still in memory.
      window.location.replace("/auth");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen">
      <PersonalBackground />
      <div aria-hidden="true" className="clock-shade" />
      <aside className="glass fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border px-3 py-6 lg:flex">
        <div className="px-3">
          <img src={CEREBRUM_LOGO} alt="Cerebrum" className="cerebrum-logo h-10 w-auto" />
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
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Sair da conta" onClick={() => void signOut()}>
            <LogOut className="size-4" />
          </Button>
        </div>
      </aside>

      <PullToRefresh moving={[headerRef, mainRef]} />

      <header ref={headerRef} className="relative z-30 flex items-center justify-between gap-3 px-5 pb-2 pt-[calc(1.5rem+env(safe-area-inset-top))] lg:hidden" data-testid="floating-header">
        <Link to="/hoje" className="flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <img src={CEREBRUM_LOGO} alt="Cerebrum" className="cerebrum-logo h-11 w-auto shrink-0" />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <Search className="size-5" strokeWidth={1.5} />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Alternar tema" onClick={() => setTheme(dark ? "light" : "dark")}>
            {dark ? <Sun className="size-5" strokeWidth={1.5} /> : <Moon className="size-5" strokeWidth={1.5} />}
          </button>
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Sair da conta" onClick={() => void signOut()}>
            <LogOut className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <main ref={mainRef} className="relative z-10 overflow-x-clip pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-60">
        <div className="mx-auto w-full max-w-4xl px-5 py-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      <CradleBar active={activeIndex} tabs={mobileNav.length + 1}>
        {mobileNav.map((item, index) => (
          <Link
            key={item.to}
            to={item.to}
            preload="render"
            data-active={index === activeIndex}
            aria-current={isActive(item.to) ? "page" : undefined}
            className="cradle-tab"
          >
            <item.icon className="size-5" />
            <span>{item.label}</span>
          </Link>
        ))}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger data-active={activeIndex === mobileNav.length} className="cradle-tab">
            <Ellipsis className="size-5" />
            <span>Mais</span>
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
                  className="surface-plain flex flex-col items-center gap-2 px-2 py-4 text-xs"
                >
                  <item.icon className="size-5 text-primary" />
                  {item.label}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </CradleBar>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
