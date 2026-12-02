"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import type { Transaction } from "@/lib/types";
import { createValidatedTransactionAction } from "@/lib/actions";
import TransactionDetail from "./TransactionDetail";

type FilterType = "all" | "expense" | "income";

type Props = {
  transactions: Transaction[];
  onDelete: (formData: FormData) => Promise<void>;
  onUpdate: (formData: FormData) => Promise<void>;
};

function getCategoryIcon(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("makan") || c.includes("food") || c.includes("kopi")) return "🍔";
  if (c.includes("transport") || c.includes("bensin") || c.includes("ojek")) return "🚗";
  if (c.includes("belanja") || c.includes("shop")) return "🛍️";
  if (c.includes("gaji") || c.includes("salary") || c.includes("bonus")) return "💼";
  if (c.includes("listrik") || c.includes("air") || c.includes("internet") || c.includes("tagihan")) return "💡";
  if (c.includes("kesehatan") || c.includes("obat") || c.includes("dokter")) return "💊";
  if (c.includes("hiburan") || c.includes("nonton") || c.includes("game")) return "🎮";
  if (c.includes("pendidikan") || c.includes("buku") || c.includes("kursus")) return "📚";
  if (c.includes("rumah") || c.includes("sewa")) return "🏠";
  return "💵";
}

export default function RecentTransactionsFeed({
  transactions,
  onDelete,
  onUpdate,
}: Props) {
  const [filter, setFilter] = useState<FilterType>("all");
  const [repeatingId, setRepeatingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const tx of transactions) {
      if (tx.type === "expense") expense++;
      else if (tx.type === "income") income++;
    }
    return { all: transactions.length, expense, income };
  }, [transactions]);

  const filtered = useMemo(() => {
    if (filter === "all") return transactions;
    return transactions.filter((t) => t.type === filter);
  }, [transactions, filter]);

  function handleRepeatToday(tx: Transaction) {
    setRepeatingId(tx.id);
    startTransition(async () => {
      try {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(now.getDate()).padStart(2, "0")}`;

        await createValidatedTransactionAction({
          date: today,
          amount: tx.amount,
          type: tx.type,
          category: tx.category,
          wallet: tx.wallet || "Tunai",
          notes: tx.notes || "",
        });

        toast.success("Transaksi diulang hari ini", {
          description: `${tx.type === "expense" ? "-" : "+"}Rp ${tx.amount.toLocaleString(
            "id-ID"
          )} · ${tx.category}`,
        });
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Gagal mengulang transaksi"
        );
      } finally {
        setRepeatingId(null);
      }
    });
  }

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Filter transaksi terbaru"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <div className="inline-flex items-center gap-1 rounded-xl bg-gray-100 dark:bg-gray-800/80 p-1 border border-gray-200/70 dark:border-gray-700/70">
          {(
            [
              { key: "all", label: "Semua", count: counts.all },
              { key: "expense", label: "Keluar", count: counts.expense },
              { key: "income", label: "Masuk", count: counts.income },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer ${
                  active
                    ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-2xs font-semibold"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                {tab.label} · {tab.count}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-gray-500 dark:text-gray-400">
          Klik <strong className="font-semibold">Ulangi</strong> untuk mencatat lagi hari ini
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white/60 dark:bg-gray-900/50 py-8 px-4 text-center space-y-2">
          <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
            Tidak ada transaksi dengan filter ini.
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded cursor-pointer"
          >
            Tampilkan semua
          </button>
        </div>
      ) : (
        <ul className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 divide-y divide-gray-100 dark:divide-gray-800/80 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          {filtered.map((t) => {
            const isThisRepeating = isPending && repeatingId === t.id;
            return (
              <div key={t.id} className="group">
                <TransactionDetail
                  transaction={t}
                  categoryIcon={getCategoryIcon(t.category)}
                  onDelete={onDelete}
                  onUpdate={onUpdate}
                />
                <div className="px-4 pb-2.5 -mt-1 flex items-center justify-end">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRepeatToday(t)}
                    aria-label={`Ulangi transaksi ${t.category} hari ini`}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200/90 dark:border-gray-700/80 bg-gray-50/90 dark:bg-gray-800/70 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:border-red-500/70 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50 transition cursor-pointer"
                  >
                    <span aria-hidden="true">↻</span>
                    <span>{isThisRepeating ? "Mengulang..." : "Ulangi hari ini"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </ul>
      )}
    </div>
  );
}