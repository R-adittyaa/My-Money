"use client";

import { useState } from "react";

export type DailyCashflowPoint = {
  day: number;
  date: string;
  income: number;
  expense: number;
  net: number;
};

type Props = {
  points: DailyCashflowPoint[];
  monthLabel: string;
};

function formatRupiah(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + "Rp " + Math.abs(n).toLocaleString("id-ID");
}

export default function DailySparkline({ points, monthLabel }: Props) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!points.length) return null;

  const width = 480;
  const height = 110;
  const padX = 10;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxAbs = Math.max(
    ...points.map((p) => Math.max(Math.abs(p.net), p.expense, p.income)),
    1
  );

  const zeroY = padY + innerH / 2;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * innerW;
    const y = zeroY - (p.net / maxAbs) * (innerH / 2);
    return { x, y, point: p };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`;

  const active =
    hoveredIdx !== null ? coords[hoveredIdx] : coords[coords.length - 1];

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400 font-semibold">
            Arus Kas Bersih Harian · {monthLabel}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 tabular-nums">
            Tgl {active.point.day}:{" "}
            <span
              className={`font-bold ${
                active.point.net >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {active.point.net >= 0 ? "+" : ""}
              {formatRupiah(active.point.net)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400">
            ↓ {formatRupiah(active.point.income)}
          </span>
          <span className="text-red-600 dark:text-red-400">
            ↑ {formatRupiah(active.point.expense)}
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-28 overflow-visible select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="sparklineFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Garis nol */}
          <line
            x1={padX}
            y1={zeroY}
            x2={width - padX}
            y2={zeroY}
            stroke="currentColor"
            strokeDasharray="3 3"
            className="text-gray-300 dark:text-gray-700"
            strokeWidth="1"
          />

          {/* Area di bawah kurva */}
          <path d={areaPath} fill="url(#sparklineFill)" />

          {/* Garis tren */}
          <path
            d={linePath}
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Titik & zona hover per hari */}
          {coords.map((c, idx) => {
            const isSelected =
              hoveredIdx === idx || (hoveredIdx === null && idx === coords.length - 1);
            return (
              <g key={c.point.date}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 4.5 : 2.5}
                  className={
                    c.point.net >= 0
                      ? "fill-emerald-500 stroke-white dark:stroke-gray-900"
                      : "fill-red-500 stroke-white dark:stroke-gray-900"
                  }
                  strokeWidth="1.5"
                />
                <rect
                  x={c.x - innerW / points.length / 2}
                  y={0}
                  width={Math.max(innerW / points.length, 10)}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}