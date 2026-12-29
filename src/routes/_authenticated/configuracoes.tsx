import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Blend,
  CalendarCheck,
  ChevronRight,
  Image,
  LayoutGrid,
  LogOut,
  Mic,
  Palette,
  Type,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { resolveTabs } from "@/components/layout/AppShell";
import { BackgroundSettings } from "@/components/settings/BackgroundSettings";
import { GlassOpacitySettings } from "@/components/settings/GlassOpacitySettings";
import { MenuSettings } from "@/components/settings/MenuSettings";
import { ProfileSettings } from "@/components/settings/ProfileSettings";
import { SiriSettings } from "@/components/settings/SiriSettings";
import { ThemeColorPicker, ThemeModePicker } from "@/components/settings/ThemeColorPicker";
import { Surface } from "@/components/Surface";
import { PageHeader, SectionTitle } from "@/components/ui-kit";
import { useProfile } from "@/hooks/use-profile";
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/integrations/supabase/client";
import { signOutAndClear } from "@/lib/account-cache";
import { normalizeBackground } from "@/lib/background";
import { holdGlass } from "@/lib/still-glass";
import { normalizeGlassOpacity } from "@/lib/theme-color";
import { cn } from "@/lib/utils";

/** Each subject has a screen of its own; the first page only lists them. */
const SCREENS = {
  perfil: { title: "Perfil e metas", subtitle: "Sua foto, seu nome e suas metas.", View: ProfileSettings },
  cores: { title: "Tema e cores", subtitle: "Claro ou escuro, e as cores do app.", View: ColorSettings },
  fundo: { title: "Imagem de fundo", subtitle: "A imagem que fica atrás de tudo.", View: BackgroundSettings },
  vidro: { title: "Vidro dos cartões", subtitle: "O quanto o fundo aparece por trás.", View: GlassOpacitySettings },
  menu: { title: "Menu e módulos", subtitle: "O que aparece no app e na barra de baixo.", View: MenuSettings },
  siri: { title: "Siri e Atalhos", subtitle: "Crie eventos só falando.", View: SiriSettings },
} as const;
type Screen = keyof typeof SCREENS;

export const Route = createFileRoute("/_authenticated/configuracoes")({
  validateSearch: z.object({
    tela: z.enum(Object.keys(SCREENS) as [Screen, ...Screen[]]).optional().catch(undefined),
  }),
  head: () => ({
    meta: [
      { title: "Configurações — Cerebrum" },
      { name: "description", content: "Ajuste seu perfil, a aparência e o menu do Cerebrum." },
      { property: "og:title", content: "Configurações — Cerebrum" },
      { property: "og:description", content: "Preferências e metas do seu Cerebrum." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function ColorSettings() {
  return (
    <div className="space-y-8">
      <section>
        <SectionTitle>Tema</SectionTitle>
        <ThemeModePicker />
      </section>
      <section>
        <SectionTitle>Cores</SectionTitle>
        <ThemeColorPicker />
      </section>
    </div>
  );
}

function SettingsPage() {
  const { tela } = Route.useSearch();
  const router = useRouter();
  const navigate = useNavigate();
  const view = useRef<HTMLDivElement>(null);
  /** Set by a tap: which way the next screen comes in. A back swipe brings its own animation. */
  const way = useRef<1 | -1 | 0>(0);
  const cameFromList = useRef(false);

  useLayoutEffect(() => {
    const from = way.current;
    way.current = 0;
    const el = view.current;
    if (!from || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const release = holdGlass([el]);
    const slide = el.animate(
      [
        { transform: `translateX(${from * 36}px)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 280, easing: "cubic-bezier(.22,.8,.24,1)" },
    );
    slide.finished.catch(() => undefined).then(release);
    return () => slide.cancel();
  }, [tela]);

  const open = () => {
    way.current = 1;
    cameFromList.current = true;
  };
  const back = () => {
    way.current = -1;
    // Really going back keeps the place in the list; without a list behind, it opens.
    if (cameFromList.current) router.history.back();
    else void navigate({ to: "/configuracoes", search: {}, replace: true });
    cameFromList.current = false;
  };

  const screen = tela && SCREENS[tela];
  return (
    <div ref={view} key={tela ?? "lista"} className="mx-auto max-w-2xl">
      {screen ? (
        <>
          <button
            type="button"
            onClick={back}
            className="plain-control -mt-2 mb-3 inline-flex h-11 items-center gap-1.5 rounded-lg pr-3 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-4 rotate-180" /> Configurações
          </button>
          <PageHeader title={screen.title} subtitle={screen.subtitle} />
          <screen.View />
        </>
      ) : (
        <SettingsList onOpen={open} />
      )}
    </div>
  );
}

function SettingsList({ onOpen }: { onOpen: () => void }) {
  const { data: profile } = useProfile();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [account, setAccount] = useState<string | null>(null);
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

  const tabs = resolveTabs(profile?.modules, profile?.hidden_modules);
  const themeName = { light: "Claro", dark: "Escuro", system: "Automático" }[theme];
  return (
    <>
      <PageHeader title="Configurações" />
      <div className="space-y-7">
        <Group>
          <Row icon={UserRound} label={profile?.name || "Seu perfil"} hint="Foto, nome e metas" tela="perfil" onOpen={onOpen} />
        </Group>

        <Group title="Aparência">
          <Row icon={Palette} label="Tema e cores" value={themeName} tela="cores" onOpen={onOpen} />
          <Row
            icon={Image}
            label="Imagem de fundo"
            value={normalizeBackground(profile?.background_settings).kind === "image" ? "Sua foto" : "Original"}
            tela="fundo" onOpen={onOpen}
          />
          <Row icon={Blend} label="Vidro dos cartões" value={`${normalizeGlassOpacity(profile?.glass_opacity)}%`} tela="vidro" onOpen={onOpen} />
          <Link to="/hoje" search={{ textos: true }} className={ROW}>
            <Body icon={Type} label="Textos da aba Hoje" hint="Tamanho e posição das letras" arrow />
          </Link>
        </Group>

        <Group title="Organização">
          <Row icon={LayoutGrid} label="Menu e módulos" hint={tabs.map((t) => t.label).join(", ")} tela="menu" onOpen={onOpen} />
          <Link to="/retroativo" className={ROW}>
            <Body icon={CalendarCheck} label="Marcar dias anteriores" hint="Hábitos e tarefas que você esqueceu" arrow />
          </Link>
        </Group>

        <Group title="Integrações">
          <Row icon={Mic} label="Siri e Atalhos" hint="Crie eventos falando" tela="siri" onOpen={onOpen} />
        </Group>

        <Group title="Conta" note="Seus dados ficam salvos na nuvem e acompanham você em qualquer aparelho.">
          <button type="button" onClick={() => void signOut()} className={cn("plain-control", ROW)}>
            <Body icon={LogOut} label="Sair da conta" hint={account ?? undefined} />
          </button>
        </Group>
      </div>
    </>
  );
}

const ROW =
  "flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:opacity-60";

function Group({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return (
    <section>
      {title && <SectionTitle>{title}</SectionTitle>}
      <Surface glass="liquid">
        <div className="divide-y divide-border">{children}</div>
      </Surface>
      {note && <p className="mt-3 px-1 text-xs text-muted-foreground">{note}</p>}
    </section>
  );
}

type BodyProps = { icon: LucideIcon; label: string; hint?: string | undefined; value?: string; arrow?: boolean };

/** Opens one of `SCREENS`. */
function Row({ tela, onOpen, ...body }: BodyProps & { tela: Screen; onOpen: () => void }) {
  return (
    <Link to="/configuracoes" search={{ tela }} onClick={onOpen} className={ROW}>
      <Body {...body} arrow />
    </Link>
  );
}

function Body({ icon: Icon, label, hint, value, arrow }: BodyProps) {
  return (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/10">
        <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{label}</span>
        {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
      </span>
      {value && <span className="num shrink-0 text-sm text-muted-foreground">{value}</span>}
      {arrow && <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
    </>
  );
}
