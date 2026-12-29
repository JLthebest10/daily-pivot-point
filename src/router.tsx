import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Dados recentes são reutilizados na hora ao trocar de módulo.
        staleTime: 60_000,
        gcTime: 30 * 60_000,
        refetchOnWindowFocus: false,
        // Older data shows at once and is checked in the background: never left as it was saved.
        refetchOnMount: true,
        refetchOnReconnect: true,
        retry: 1,
        // Mantém a lista anterior visível enquanto os novos filtros carregam.
        placeholderData: <T,>(prev: T) => prev,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Pré-carrega o módulo ao passar o mouse/tocar, para abrir instantaneamente.
    defaultPreload: "render",
    defaultPreloadDelay: 0,
    defaultPreloadStaleTime: 10 * 60_000,
  });

  return router;
};
