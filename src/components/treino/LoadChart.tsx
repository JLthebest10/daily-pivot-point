import { useEffect, useRef, useState, type PointerEvent } from "react";
import { shortDate } from "@/lib/format";
import { formatDecimal } from "@/lib/training";
import type { LoadPoint } from "@/lib/training-plans";

/** Maior carga por sessão. `mini`: só a linha, para as listas; o grande mostra a sessão tocada. */
export function LoadChart({
  points,
  name,
  mini,
}: {
  points: LoadPoint[];
  name: string;
  mini?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setW(el.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const h = mini ? 42 : 200;
  const [top, bottom, side] = mini ? [8, 8, 7] : [32, 28, 12];
  const kg = points.map((p) => p.kg);
  const lo = Math.min(...kg);
  const hi = Math.max(...kg);
  const time = points.map((p) => Date.parse(p.date));
  const span = time.at(-1)! - time[0]!;
  const n = points.length - 1;
  // Sessões no mesmo dia ficam lado a lado em vez de uma sobre a outra.
  const x = (i: number) =>
    side + (span ? (time[i]! - time[0]!) / span : n ? i / n : 0) * (w - side * 2);
  const y = (v: number) =>
    hi === lo ? (top + h - bottom) / 2 : top + (1 - (v - lo) / (hi - lo)) * (h - top - bottom);
  const line = kg.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const base = h - bottom + 6;

  function read(e: PointerEvent<HTMLDivElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setAt(kg.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));
  }
  const touch = mini
    ? {}
    : {
        onPointerDown: read,
        onPointerMove: read,
        onPointerLeave: () => setAt(null),
        onPointerCancel: () => setAt(null),
      };

  return (
    <div
      ref={box}
      className="tr-chart"
      style={{ height: h }}
      data-mini={mini || undefined}
      {...touch}
    >
      {w > 0 && (
        <svg
          width={w}
          height={h}
          role="img"
          aria-label={`Carga de ${name}: de ${formatDecimal(kg[0])} para ${formatDecimal(kg[n])} quilos`}
        >
          {!mini && <path className="axis" d={`M0 ${base}H${w}`} />}
          <path className="area" d={`${line}L${x(n)} ${base}L${x(0)} ${base}Z`} />
          <path className="line" d={line} />
          <circle cx={x(n)} cy={y(kg[n]!)} r={mini ? 3.5 : 5} />
          {!mini && (
            <>
              {at === null && (
                <>
                  <text x={x(0)} y={y(kg[0]!) - 12}>
                    {formatDecimal(kg[0])} kg
                  </text>
                  <text x={x(n)} y={y(kg[n]!) - 14} textAnchor="end" className="strong">
                    {formatDecimal(kg[n])} kg
                  </text>
                </>
              )}
              <text x={side} y={h - 5} className="date">
                {shortDate(points[0]!.date)}
              </text>
              <text x={w - side} y={h - 5} textAnchor="end" className="date">
                {shortDate(points[n]!.date)}
              </text>
              {at !== null && (
                <>
                  <path className="axis" d={`M${x(at)} ${top - 8}V${base}`} />
                  <circle cx={x(at)} cy={y(kg[at]!)} r={5} />
                </>
              )}
            </>
          )}
        </svg>
      )}
      {at !== null && (
        <output style={{ left: Math.min(Math.max(x(at), 84), w - 84) }}>
          {shortDate(points[at]!.date)} · {formatDecimal(kg[at])} kg · {points[at]!.sets.length}{" "}
          {points[at]!.sets.length === 1 ? "série" : "séries"}
        </output>
      )}
    </div>
  );
}
