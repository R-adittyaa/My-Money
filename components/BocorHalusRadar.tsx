"use client";

import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/types";

type Props = {
  transactions: Transaction[];
  defaultMaxAmount?: number;
  defaultDays?: 7 | 14;
};

type LeakItem = {
  key: string;
  label: string;
  category: string;
  wallet: string;
  count: number;
  totalAmount: number;
  avgAmount: number;
  monthlyProjection: number;
  lastDate: string;
};

const THRESHOLD_OPTIONS = [25000, 35000, 50000];

function normalizeLabel(tx: Transaction): string {
  const note = tx.notes?.trim();
  if (note) {
    return note
      .replace(/\s*\((?:patungan|bagi|\+ongkir|-diskon)[^)]*\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  if (tx.location?.trim()) return tx.location.trim();
  return tx.category;
}

export default function BocorHalusRadar({
  transactions,
  defaultMaxAmount = 35000,
  defaultDays = 14,
}: Props) {
  const [days, setDays] = useState<7 | 14>(defaultDays);
  const [maxAmount, setMaxAmount] = useState<number>(defaultMaxAmount);
  const [expanded, setExpanded] = useState<boolean>(true);

  const radar = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const recentSmallExpenses = transactions.filter((tx) => {
      if (tx.type !== "expense") return false;
      if (!tx.date || tx.date < cutoffIso) return false;
      return tx.amount > 0 && tx.amount <= maxAmount;
    });

    const grouped = new Map<string, LeakItem>();

    for (const tx of recentSmallExpenses) {
      const label = normalizeLabel(tx);
      const groupKey = `${label.toLowerCase()}__${tx.category.toLowerCase()}`;

      const existing = grouped.get(groupKey);
      if (!existing) {
        grouped.set(groupKey, {
          key: groupKey,
          label,
          category: tx.category,
          wallet: tx.wallet,
          count: 1,
          totalAmount: tx.amount,
          avgAmount: tx.amount,
          monthlyProjection: 0,
          lastDate: tx.date,
        });
      } else {
        const nextCount = existing.count + 1;
        const nextTotal = existing.totalAmount + tx.amount;
        grouped.set(groupKey, {
          ...existing,
          count: nextCount,
          totalAmount: nextTotal,
          avgAmount: Math.round(nextTotal / nextCount),
          lastDate: tx.date > existing.lastDate ? tx.date : existing.lastDate,
        });
      }
    }

    const leaks = Array.from(grouped.values())
      .filter((item) => item.count >= 2)
      .map((item) => ({
        ...item,
        monthlyProjection: Math.round((item.totalAmount / days) * 30),
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    const totalSmallSpend = recentSmallExpenses.reduce(
      (sum, tx) => sum + tx.amount,
      0
    );
    const totalLeaksSpend = leaks.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalMonthlyProjection = leaks.reduce(
      (sum, item) => sum + item.monthlyProjection,
      0
    );

    return {
      leaks,
      smallCount: recentSmallExpenses.length,
      totalSmallSpend,
      totalLeaksSpend,
      totalMonthlyProjection,
    };
  }, [transactions, days, maxAmount]);

  return (
    <section className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-amber-500" />
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
              Bocor Halus Radar
            </span>
          </div>
          <h2 className="font-bold text-sm sm:text-base tracking-tight text-gray-900 dark:text-gray-100">
            {radar.leaks.length > 0
              ? `Terdeteksi ${radar.leaks.length} pola receh berulang (${days} hari)`
              : `Belum ada pola receh berulang (${days} hari)`}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Pengeluaran ≤ Rp {maxAmount.toLocaleString("id-ID")} yang muncul ≥ 2x.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800/90 p-0.5 border border-gray-200/70 dark:border-gray-700/70">
            {([7, 14] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  days === d
                    ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-2xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {d}h
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 px-2.5 py-1 text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:border-amber-500 transition cursor-pointer"
          >
            {expanded ? "Ringkas" : "Detail"}
          </button>
        </div>
      </div>

      {/* Ringkasan Angka */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-gray-50 dark:bg-gray-950/60 border border-gray-200/70 dark:border-gray-800 p-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
            Receh {days}h
          </span>
          <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5 block">
            Rp {radar.totalSmallSpend.toLocaleString("id-ID")}
          </span>
          <span className="text-[10px] text-gray-400 tabular-nums">
            {radar.smallCount} transaksi
          </span>
        </div>

        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 p-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
            Berulang ≥2x
          </span>
          <span className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200 tabular-nums mt-0.5 block">
            Rp {radar.totalLeaksSpend.toLocaleString("id-ID")}
          </span>
          <span className="text-[10px] text-amber-700/80 dark:text-amber-300/80 tabular-nums">
            {radar.leaks.length} pola
          </span>
        </div>

        <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-800/60 p-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
            Est. 30 Hari
          </span>
          <span className="text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5 block">
            Rp {radar.totalMonthlyProjection.toLocaleString("id-ID")}
          </span>
          <span className="text-[10px] text-rose-600/80 dark:text-rose-400/80">
            bila berlanjut
          </span>
        </div>
      </div>

      {/* Filter Batas Nominal Receh */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
        <span className="text-gray-500 dark:text-gray-400 font-medium">
          Batas nominal receh:
        </span>
        <div className="flex items-center gap-1">
          {THRESHOLD_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setMaxAmount(opt)}
              className={`px-2 py-0.5 rounded-lg border font-semibold tabular-nums transition cursor-pointer ${
                maxAmount === opt
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-amber-500"
              }`}
            >
              ≤ {(opt / 1000).toFixed(0)}rb
            </button>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="space-y-2">
          {radar.leaks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-4 text-center text-xs text-gray-500 dark:text-gray-400">
              Tidak ada pengeluaran kecil ≤ Rp {maxAmount.toLocaleString("id-ID")} yang
              berulang ≥ 2 kali dalam {days} hari terakhir.
            </div>
          ) : (
            radar.leaks.slice(0, 5).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-gray-100 truncate">
                      {item.label}
                    </span>
                    <span className="shrink-0 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {item.count}x
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                    {item.category} · rata-rata Rp {item.avgAmount.toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 tabular-nums block">
                    Rp {item.totalAmount.toLocaleString("id-ID")}
                  </span>
                  <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 tabular-nums block">
                    ~Rp {item.monthlyProjection.toLocaleString("id-ID")}/bln
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}