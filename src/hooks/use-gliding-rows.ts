import { useEffect, useRef, useState } from "react";

/**
 * Rows that glide between "to do" and "done" (styles: `.day-list`). `touch` marks a row as on the
 * move for `lift` ms: until it has passed the others and is settling in.
 */
export function useGlidingRows(lift: number) {
  // The rows on the move, and which way each one goes.
  const [moving, setMoving] = useState<Record<string, "check" | "uncheck">>({});
  // The check is seen before the row leaves; a second quick tap must not hold the first row back.
  const [wait, setWait] = useState(false);
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const busy = Object.keys(moving).length > 0;

  const touch = (id: string, wasDone: boolean) => {
    window.clearTimeout(timers.current.get(id));
    setWait(!wasDone && !busy);
    setMoving((now) => ({ ...now, [id]: wasDone ? "uncheck" : "check" }));
    timers.current.set(
      id,
      window.setTimeout(() => {
        timers.current.delete(id);
        setMoving(({ [id]: _, ...rest }) => rest);
      }, lift),
    );
  };

  return { moving, wait, busy, touch };
}
