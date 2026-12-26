import { useEffect, useId, useRef, useState } from "react";
import type { Point } from "../engine/types";
import { percent, whole } from "./format";

const H = 230, TOP = 14, BOTTOM = 26, LEFT = 50, RIGHT = 12;
const short = (n: number) => (n >= 1e9 ? `${n / 1e9}B` : n >= 1e6 ? `${n / 1e6}M` : n >= 1e4 ? `${n / 1e3}K` : whole(n));

/** The running estimate against the true odds, with the range ordinary luck would leave it in. */
export function SettleChart({ history, truth, truthName, unit }: { history: Point[]; truth: number; truthName: string; unit: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId();

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(260, e.contentRect.width)));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  // Start where the estimate begins to mean something: about when the first one is due.
  const first = Math.max(10, 10 ** Math.floor(Math.log10(1 / truth)));
  const total = history.at(-1)?.n ?? 0;
  const last = Math.max(first * 100, 10 ** Math.ceil(Math.log10(Math.max(1, total))));
  const spread = Math.sqrt(truth * (1 - truth));
  const reach = (2.4 * spread) / Math.sqrt(first);
  const lo = Math.max(0, truth - reach), hi = Math.min(1, truth + reach);

  const x = (n: number) => LEFT + ((width - LEFT - RIGHT) * Math.log(n / first)) / Math.log(last / first);
  const y = (p: number) => TOP + ((H - TOP - BOTTOM) * (hi - p)) / (hi - lo);

  const steps = Array.from({ length: 41 }, (_, i) => first * (last / first) ** (i / 40));
  const edge = (sign: number) => steps.map(n => `${x(n).toFixed(1)},${y(Math.min(1, Math.max(0, truth + (sign * 1.96 * spread) / Math.sqrt(n)))).toFixed(1)}`);
  const points = history.filter(h => h.n >= first);
  const line = points.map(h => `${x(h.n).toFixed(1)},${y(h.p).toFixed(1)}`).join(" ");
  const end = points.at(-1);
  const at = hover === null ? null : points.reduce<Point | null>((a, b) => (!a || Math.abs(x(b.n) - hover) < Math.abs(x(a.n) - hover) ? b : a), null);

  const decades: number[] = [];
  for (let n = first; n <= last * 1.001; n *= 10) decades.push(n);
  const ticks = [lo, truth, hi];
  const shownY = (p: number) => Math.min(H - BOTTOM, Math.max(TOP, y(p)));

  return (
    <figure className="settle">
      <ul className="legend" aria-hidden="true">
        <li><i className="k-line" />What you’ve dealt</li>
        <li><i className="k-truth" />{truthName}: {percent(truth)}</li>
        <li><i className="k-band" />Ordinary luck</li>
      </ul>
      <div ref={box} className="plot">
        <svg width={width} height={H} role="img"
          aria-label={end ? `After ${whole(end.n)} ${unit} the estimate is ${percent(end.p)}. ${truthName}: ${percent(truth)}.` : `Not enough ${unit} yet.`}
          onPointerMove={e => setHover(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setHover(null)}>
          <clipPath id={clip}><rect x={LEFT} y={TOP - 5} width={width - LEFT - RIGHT + 6} height={H - TOP - BOTTOM + 10} /></clipPath>
          {decades.map(n => (
            <g key={n}>
              <line className="grid" x1={x(n)} x2={x(n)} y1={TOP} y2={H - BOTTOM} />
              <text x={x(n)} y={H - 8} textAnchor={n === last ? "end" : "middle"}>{short(n)}</text>
            </g>
          ))}
          <polygon className="band" clipPath={`url(#${clip})`} points={[...edge(1), ...edge(-1).reverse()].join(" ")} />
          {ticks.map((p, i) => <text key={i} x={LEFT - 8} y={y(p) + 4} textAnchor="end">{percent(p)}</text>)}
          <line className="truth" x1={LEFT} x2={width - RIGHT} y1={y(truth)} y2={y(truth)} />
          <g clipPath={`url(#${clip})`}>
            <polyline className="line" points={line} />
          </g>
          {end && !at && <circle className="dot" r={5} cx={x(end.n)} cy={shownY(end.p)} />}
          {at && <>
            <line className="cross" x1={x(at.n)} x2={x(at.n)} y1={TOP} y2={H - BOTTOM} />
            <circle className="dot" r={5} cx={x(at.n)} cy={shownY(at.p)} />
          </>}
        </svg>
        {!end && <p className="wait">Your line starts after {whole(first)} {unit}.</p>}
        {at && <p className="tip" style={{ left: Math.min(width - 150, Math.max(LEFT, x(at.n) - 70)) }}>
          <b>{percent(at.p)}</b> after {whole(at.n)} {unit}
        </p>}
      </div>
      <figcaption>Early on, anything can happen. The more you deal, the narrower the shaded range that luck allows: about 19 times in 20 the line sits inside it.</figcaption>
    </figure>
  );
}
