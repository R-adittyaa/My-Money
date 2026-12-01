"use client";

import { useState } from "react";
import Link from "next/link";

type Props = {
  processedCount: number;
};

export default function RecurringSyncBanner({ processedCount }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (processedCount <= 0 || dismissed) return null;

  return (
    <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-4 py-3 flex items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" />
        <p className="text-amber-950 dark:text-amber-100 truncate">
          <strong>{processedCount} transaksi berulang</strong> otomatis diproses ke catatanmu.
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/berulang"
          className="font-semibold text-amber-700 dark:text-amber-300 hover:underline"
        >
          Lihat →
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup notifikasi"
          className="text-amber-700/70 hover:text-amber-950 dark:text-amber-300/70 dark:hover:text-white px-1 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  );
}