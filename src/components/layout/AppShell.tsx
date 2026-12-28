import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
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
import { useEffect, useRef, useState } from "react";
import {
  applyBackgroundColor,
  applyGlassOpacity,
  applyPrimaryColor,
  cacheBackgroundColor,
  cachePrimaryColor,
  cachedBackgroundColor,
  cachedPrimaryColor,
} from "@/lib/theme-color";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchList } from "@/lib/db";
import { CEREBRUM_LOGO } from "@/lib/cerebrum-logo";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-profile";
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
    applyGlassOpacity(profile?.glass_opacity);
  }, [profile]);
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mobileNav = resolveTabs(profile?.modules, profile?.hidden_modules);
  const nav = visibleNav(profile?.hidden_modules);
  const barRef = useRef<HTMLElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef({ x: 0, velocity: 0, initialized: false });
  const tabIndex = mobileNav.findIndex((item) => pathname === item.to || pathname.startsWith(item.to + "/"));
  const activeIndex = moreOpen || tabIndex < 0 ? mobileNav.length : tabIndex;
  const tabKey = mobileNav.map((item) => item.to).join(",");

  useEffect(() => {
    const bar = barRef.current;
    const capsule = capsuleRef.current;
    if (!bar || !capsule) return;
    const items = Array.from(bar.querySelectorAll<HTMLElement>("[data-nav-index]"));
    const target = items[activeIndex];
    if (!target) return;
    const motion = motionRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastTime = 0;
    const leftOf = (item: HTMLElement) => item.getBoundingClientRect().left - bar.getBoundingClientRect().left - bar.clientLeft;
    // Positions are measured once per layout, never per animation frame:
    // reading layout 60x/s was dropping frames while the new screen mounted.
    let positions = items.map((item) => ({ left: leftOf(item), width: Math.max(1, item.offsetWidth) }));
    let destination = positions[activeIndex]?.left ?? leftOf(target);
    const paint = () => {
      const stretch = reduced.matches ? 0 : Math.min(0.065, Math.abs(motion.velocity) / 10000);
      capsule.style.transform = `translate3d(${motion.x}px, 0, 0) scaleX(${1 + stretch}) scaleY(${1 - stretch / 2})`;
      items.forEach((item, index) => {
        const pos = positions[index];
        if (!pos) return;
        const arrival = Math.max(0, 1 - Math.abs(motion.x - pos.left) / pos.width);
        item.style.setProperty("--tab-arrival", `${arrival * 100}%`);
      });
    };
    const tick = (time: number) => {
      const dt = Math.min((time - (lastTime || time - 16)) / 1000, 0.032);
      lastTime = time;
      // Damped physical spring: preserve position and velocity across navigation.
      motion.velocity += ((destination - motion.x) * 400 - motion.velocity * 24) * dt;
      motion.x += motion.velocity * dt;
      if (Math.abs(destination - motion.x) < 0.05 && Math.abs(motion.velocity) < 0.5) {
        motion.x = destination;
        motion.velocity = 0;
        paint();
        return;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      cancelAnimationFrame(frame);
      positions = items.map((item) => ({ left: leftOf(item), width: Math.max(1, item.offsetWidth) }));
      destination = positions[activeIndex]?.left ?? leftOf(target);
      capsule.style.width = `${target.getBoundingClientRect().width}px`;
      capsule.style.height = `${target.getBoundingClientRect().height}px`;
      capsule.style.top = `${target.offsetTop}px`;
      if (!motion.initialized || reduced.matches) {
        motion.x = destination;
        motion.velocity = 0;
        motion.initialized = true;
        paint();
      } else {
        lastTime = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    reduced.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener("change", measure);
    };
  }, [activeIndex, tabKey]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const isActive = (to: string) => pathname === to || pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen">
      <PersonalBackground />
      <aside className="glass fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border px-3 py-6 lg:flex">
        <div className="px-3">
          <div className="flex items-center gap-2"><img src={CEREBRUM_LOGO} alt="" className="h-7 w-auto shrink-0" /><p className="text-base font-semibold tracking-tight">Cerebrum</p></div>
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

      <header className="relative z-30 flex items-center justify-between gap-3 px-5 pb-2 pt-[calc(1.5rem+env(safe-area-inset-top))] lg:hidden" data-testid="floating-header">
        <Link to="/hoje" className="flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <img src={CEREBRUM_LOGO} alt="" className="h-8 w-auto shrink-0" />
          <span className="whitespace-nowrap text-xl font-medium tracking-tight">Cerebrum</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <Search className="size-5" strokeWidth={1.5} />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Alternar tema" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Moon className="size-5" strokeWidth={1.5} />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full border border-foreground/30 bg-transparent transition-colors hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Sair da conta" onClick={() => void signOut()}>
            <LogOut className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <main className="relative z-10 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-60">
        <div className="mx-auto w-full max-w-4xl px-5 py-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      <nav ref={barRef} aria-label="Abas principais" className="glass liquid-bar fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-full p-1.5 lg:hidden">
        <div ref={capsuleRef} aria-hidden="true" data-testid="liquid-capsule" className="liquid-capsule" />
        {mobileNav.map((item, index) => (
          <Link
            key={item.to}
            to={item.to}
            preload="render"
            data-nav-index={index}
            aria-current={isActive(item.to) ? "page" : undefined}
            className="liquid-tab flex min-w-0 flex-col items-center gap-1 rounded-full border border-transparent py-2.5 text-[11px]"
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger data-nav-index={mobileNav.length} className="liquid-tab flex min-w-0 flex-col items-center gap-1 rounded-full py-2.5 text-[11px]">
            <Ellipsis className="size-5" />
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
                  className="surface-plain flex flex-col items-center gap-2 px-2 py-4 text-xs"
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
