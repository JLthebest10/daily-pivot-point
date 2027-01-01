import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { clearAccountCache } from "@/lib/account-cache";
import { forgetSignedInUser } from "@/lib/signed-in-user";

import appCss from "../styles.css?url";
import { installPressFeedback } from "../lib/press-feedback";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CEREBRUM_ICON_180, CEREBRUM_FAVICON } from "@/lib/cerebrum-icon";

const themeScript = `try{var t=localStorage.getItem('lifehub-theme')||'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.backgroundColor=d?'#18181b':'#d9d9d9';var w=localStorage.getItem('lifehub-wallpaper-cache');var g=localStorage.getItem('lifehub-wallpaper-ground')||'';var m=d?'dark':'light';document.documentElement.dataset.ground=g.indexOf('photo-')===0?g.slice(6):m;if(w&&(!g||g===m||g.indexOf('photo-')===0)){var s=document.documentElement.style;s.setProperty('--cached-wallpaper','url("'+w+'")');s.setProperty('--cached-wallpaper-size','cover');s.setProperty('--cached-wallpaper-repeat','no-repeat')}}catch(e){}`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente novamente ou volte para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", media: "(prefers-color-scheme: light)", content: "#d9d9d9" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#18181b" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      // Let the wallpaper run under the iPhone status bar (clock/signal/battery float over it)
      // instead of iOS reserving a solid black strip above the page.
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Cerebrum" },
      { title: "Cerebrum — seu sistema pessoal" },
      {
        name: "description",
        content:
          "Hábitos, treino, finanças, pets, calendário, tarefas e metas em um só lugar, com dados salvos na nuvem.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Exo+2:ital,wght@0,300..700;1,400..700&family=Chakra+Petch:wght@600&display=swap",
      },
      { rel: "icon", href: CEREBRUM_FAVICON, type: "image/png" },
      { rel: "apple-touch-icon", href: CEREBRUM_ICON_180, sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest?v=7" },
    ],
    scripts: [{ children: themeScript }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      forgetSignedInUser();
      // Also covers sessions that expire or end in another tab.
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        clearAccountCache();
      }
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(installPressFeedback, []);

  // Offline support (published app only; skipped in dev and inside the editor preview).
  useEffect(() => {
    if (import.meta.env.DEV || !("serviceWorker" in navigator) || window.self !== window.top) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);


  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
