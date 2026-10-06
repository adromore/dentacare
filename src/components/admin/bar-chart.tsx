"use client";

import { useState } from "react";
import { WEEKDAYS_SHORT } from "./labels";

/**
 * Single-series column chart (appointments per day). Columns ≤24px with a 4px
 * rounded cap, hairline grid, hover tooltip, only today's value labelled, and a
 * screen-reader table.
 */
export function DailyBarChart({ data, today }: { data: { dateKey: string; count: number }[]; today: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 560;
  const H = 220;
  const pad = { top: 24, right: 8, bottom: 30, left: 32 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(4, ...data.map((d) => d.count));
  const step = max <= 5 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : 10;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const band = innerW / data.length;
  const barW = Math.min(24, band * 0.5);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const label = (dateKey: string) => {
    const wd = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    return `${WEEKDAYS_SHORT[wd === 0 ? 6 : wd - 1]} ${Number(dateKey.slice(8))}`;
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Oxirgi 7 kun qabullari">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="#e5ecf7" strokeWidth={1} />
            <text x={pad.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-muted text-[11px]">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.left + band * i + band / 2;
          const h = Math.max(0, y(0) - y(d.count));
          const r = Math.min(4, h);
          const x = cx - barW / 2;
          const yTop = y(d.count);
          const isToday = d.dateKey === today;
          // Rounded data-end, square at the baseline.
          const path =
            h > 0
              ? `M${x},${y(0)} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${y(0)} Z`
              : "";
          return (
            <g key={d.dateKey} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* generous hit target */}
              <rect x={pad.left + band * i} y={pad.top} width={band} height={innerH} fill="transparent" />
              {path ? <path d={path} fill={hover === i ? "#1f57e6" : "#2f6bff"} /> : null}
              {isToday && d.count > 0 ? (
                <text x={cx} y={yTop - 6} textAnchor="middle" className="fill-ink text-[12px] font-semibold">
                  {d.count}
                </text>
              ) : null}
              <text x={cx} y={H - 10} textAnchor="middle" className={isToday ? "fill-ink text-[11px] font-semibold" : "fill-muted text-[11px]"}>
                {label(d.dateKey)}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null ? (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg"
          style={{ left: `${((pad.left + (innerW / data.length) * (hover + 0.5)) / W) * 100}%`, top: 0 }}
        >
          {label(data[hover].dateKey)}: <b>{data[hover].count}</b> ta qabul
        </div>
      ) : null}
      <table className="sr-only">
        <caption>Oxirgi 7 kun qabullari</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.dateKey}>
              <th>{d.dateKey}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
