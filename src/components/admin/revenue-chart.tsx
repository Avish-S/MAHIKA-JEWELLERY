"use client";

import { formatINR } from "@/lib/utils";
import * as React from "react";

interface Point {
  month: string;
  revenue: number;
  orders: number;
}

/**
 * Monthly revenue columns.
 *
 * Single series, so there is no legend — the panel title names what is plotted.
 * Marks follow the house spec: columns capped at 24px with a 4px rounded cap and
 * a square baseline, hairline recessive gridlines, and no value on every column
 * (only the peak is labelled; the rest live in the tooltip and the table view).
 *
 * Gold is used only for the hover state: at 2.34:1 against this surface it fails
 * the 3:1 contrast floor, so it never carries meaning on its own.
 */
export function RevenueChart({ data }: { data: Point[] }) {
  const [active, setActive] = React.useState<number | null>(null);
  const [showTable, setShowTable] = React.useState(false);

  const width = 560;
  const height = 200;
  const pad = { top: 18, right: 12, bottom: 26, left: 52 };

  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const max = Math.max(...data.map((d) => d.revenue), 0);
  const empty = max === 0;

  // Round the axis top up to a clean number so ticks read 0 / 5,000 / 10,000.
  const niceMax = empty ? 1 : niceCeil(max);
  const ticks = [0, niceMax / 2, niceMax];

  const band = plotW / Math.max(data.length, 1);
  const barW = Math.min(24, band - 10);

  const peak = data.reduce(
    (best, d, i) => (d.revenue > (data[best]?.revenue ?? -1) ? i : best),
    0,
  );

  return (
    <div className="flex flex-col gap-3">
      {empty ? (
        <p className="py-12 text-center text-[11px] text-muted">
          No revenue recorded yet. This chart fills in as paid orders arrive.
        </p>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full"
            role="img"
            aria-label={`Revenue over the last ${data.length} months. Peak ${data[peak].month} at ${formatINR(data[peak].revenue)}.`}
          >
            {/* Gridlines + y ticks */}
            {ticks.map((tick) => {
              const y = pad.top + plotH - (tick / niceMax) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={pad.left}
                    x2={width - pad.right}
                    y1={y}
                    y2={y}
                    stroke="var(--color-line)"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[--color-muted] text-[8px]"
                  >
                    {compactINR(tick)}
                  </text>
                </g>
              );
            })}

            {data.map((d, i) => {
              const h = (d.revenue / niceMax) * plotH;
              const x = pad.left + band * i + (band - barW) / 2;
              const y = pad.top + plotH - h;
              const isActive = active === i;

              return (
                <g key={d.month}>
                  {/* Hit target spans the whole band — the column itself is a
                      small target, especially in a low month. */}
                  <rect
                    x={pad.left + band * i}
                    y={pad.top}
                    width={band}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                  />
                  <path
                    d={columnPath(x, y, barW, h, 4)}
                    fill={isActive ? "var(--color-gold-500)" : "var(--color-green-700)"}
                    className="pointer-events-none transition-[fill] duration-200"
                  />
                  <text
                    x={pad.left + band * i + band / 2}
                    y={height - 8}
                    textAnchor="middle"
                    className="pointer-events-none fill-[--color-muted] text-[8px]"
                  >
                    {d.month}
                  </text>

                  {/* Only the peak gets a direct label. */}
                  {i === peak && !isActive && (
                    <text
                      x={pad.left + band * i + band / 2}
                      y={y - 5}
                      textAnchor="middle"
                      className="pointer-events-none fill-[--color-ink-soft] text-[8px] font-medium"
                    >
                      {compactINR(d.revenue)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Tooltip */}
          {active !== null && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full border border-line bg-beige-50 px-2.5 py-1.5 shadow-pop"
              style={{
                left: `${((pad.left + band * active + band / 2) / width) * 100}%`,
                top: `${((pad.top + plotH - (data[active].revenue / niceMax) * plotH - 8) / height) * 100}%`,
              }}
              role="status"
            >
              <p className="text-[9px] uppercase tracking-luxe text-muted">
                {data[active].month}
              </p>
              <p className="text-[11px] font-medium text-green-900">
                {formatINR(data[active].revenue)}
              </p>
              <p className="text-[9px] text-muted">
                {data[active].orders} order{data[active].orders === 1 ? "" : "s"}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-expanded={showTable}
          className="cursor-pointer text-[9px] uppercase tracking-luxe text-muted transition-colors hover:text-green-700"
        >
          {showTable ? "Hide" : "View"} data table
        </button>
      </div>

      {showTable && (
        <table className="w-full border-collapse text-[10px]">
          <caption className="sr-only">Revenue by month</caption>
          <thead>
            <tr className="border-b border-line text-left">
              <th scope="col" className="py-1.5 font-medium uppercase tracking-luxe text-muted">
                Month
              </th>
              <th scope="col" className="py-1.5 text-right font-medium uppercase tracking-luxe text-muted">
                Orders
              </th>
              <th scope="col" className="py-1.5 text-right font-medium uppercase tracking-luxe text-muted">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((d) => (
              <tr key={d.month}>
                <td className="py-1.5 text-green-900">{d.month}</td>
                <td className="py-1.5 text-right text-ink-soft">{d.orders}</td>
                <td className="py-1.5 text-right text-green-900">
                  {formatINR(d.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Rounded cap, square baseline. */
function columnPath(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return "";
  const radius = Math.min(r, h, w / 2);
  return [
    `M ${x} ${y + h}`,
    `L ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + w - radius} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `L ${x + w} ${y + h}`,
    "Z",
  ].join(" ");
}

/** Round up to a clean 1/2/5 × 10ⁿ so axis ticks are readable numbers. */
function niceCeil(value: number) {
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const n = value / base;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * base;
}

/** ₹1.2L / ₹45k — axis ticks need to be short. */
function compactINR(paise: number) {
  const rupees = paise / 100;
  if (rupees >= 10_000_000) return `₹${(rupees / 10_000_000).toFixed(1)}Cr`;
  if (rupees >= 100_000) return `₹${(rupees / 100_000).toFixed(1)}L`;
  if (rupees >= 1_000) return `₹${Math.round(rupees / 1_000)}k`;
  return `₹${Math.round(rupees)}`;
}
