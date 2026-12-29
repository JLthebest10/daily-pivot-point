import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { claimAccountCache } from "@/lib/account-cache";
import { signedInUser } from "@/lib/signed-in-user";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const user = await signedInUser();
    if (!user) throw redirect({ to: "/auth" });
    claimAccountCache(user.id, context.queryClient);
    return { user };
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
