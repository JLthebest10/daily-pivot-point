import type { QueryClient } from "@tanstack/react-query";

/** Pictures: they never change under the same address, so refreshing them only costs data. */
const PICTURES = new Set<unknown>(["profile-photo", "background-image", "signed-url", "media-url"]);
const PATIENCE_MS = 8_000;

/** Brings the screen's data up to date; other screens catch up when opened. False if it could not. */
export async function refreshAll(qc: QueryClient): Promise<boolean> {
  if (!navigator.onLine) return false;
  const data = { predicate: ({ queryKey }: { queryKey: readonly unknown[] }) => !PICTURES.has(queryKey[0]) };
  let timer = 0;
  const late = new Promise<false>((resolve) => {
    timer = window.setTimeout(() => resolve(false), PATIENCE_MS);
  });
  const done = qc
    .invalidateQueries(data)
    .then(() => !qc.getQueryCache().findAll({ ...data, type: "active" }).some((q) => q.state.status === "error"));
  try {
    return await Promise.race([done, late]);
  } finally {
    window.clearTimeout(timer);
  }
}

type SharedRow = { id: string; shared_with_email?: string | null; updated_at?: string };

/** The most recent shared tasks (given or received) among the lists on this phone. */
export function sharedTaskIds(lists: (SharedRow[] | undefined)[], limit = 50): string[] {
  const newest = new Map<string, string>();
  for (const row of lists.flatMap((list) => list ?? [])) {
    if (row.shared_with_email) newest.set(row.id, row.updated_at ?? "");
  }
  return [...newest]
    .sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0))
    .slice(0, limit)
    .map(([id]) => id)
    .sort();
}
