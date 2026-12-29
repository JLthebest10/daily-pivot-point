import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { db, isOptimisticId } from "@/lib/db";
import { sharedTaskIds } from "@/lib/refresh";
import type { Task } from "@/lib/planner";

const EVERY_MS = 4_000;

/**
 * Keeps shared tasks the same on both phones while the app is on screen: a very small question
 * ("which tasks were shared with me, and when did the shared ones last change?") every few
 * seconds. The lists are fetched again only when the answer changes.
 */
export function useSharedTaskSync() {
  const qc = useQueryClient();
  useEffect(() => {
    let last: string | null = null;
    let timer = 0;
    let asking = false;
    let stopped = false;

    const ask = async () => {
      const { data: received, error } = await db.from("task_shares").select("task_id").order("task_id");
      if (error) return null;
      const lists = qc.getQueriesData<(Task & { updated_at?: string })[]>({ queryKey: ["tasks"] });
      const ids = sharedTaskIds(lists.map(([, rows]) => rows)).filter((id) => !isOptimisticId(id));
      if (ids.length === 0) return JSON.stringify([received]);
      const { data: shared, error: failed } = await db.from("tasks").select("id,updated_at").in("id", ids).order("id");
      return failed ? null : JSON.stringify([received, shared]);
    };

    const check = async () => {
      window.clearTimeout(timer);
      // While something is being saved, the screen is ahead of the server: wait for it.
      if (!asking && document.visibilityState === "visible" && navigator.onLine && qc.isMutating() === 0) {
        asking = true;
        try {
          const answer = await ask();
          if (!stopped && answer !== null && answer !== last && qc.isMutating() === 0) {
            last = answer;
            await qc.invalidateQueries({ queryKey: ["tasks"] });
          }
        } catch {
          /* no connection: the next round tries again */
        } finally {
          asking = false;
        }
      }
      if (!stopped) {
        window.clearTimeout(timer);
        timer = window.setTimeout(check, EVERY_MS);
      }
    };
    const onReturn = () => {
      if (document.visibilityState === "visible") void check();
      else window.clearTimeout(timer);
    };

    void check();
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("online", onReturn);
    };
  }, [qc]);
}
