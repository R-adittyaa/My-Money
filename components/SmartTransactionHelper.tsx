"use client";

import { useMemo } from "react";

type HistoryItem = {
  category?: string;
  notes?: string;
  amount?: number;
};

type Props = {
  notes: string;
  currentAmount: number;
  history?: HistoryItem[];
  onSelectAmount: (nextAmount: number) => void;
  onSelectCategory: (category: string) => void;
};

const QUICK_PRESETS = [10000, 20000, 50000, 100000];

const KEYWORD_CATEGORY_MAP: { keywords: string[]; category: string }[] = [
  { keywords: ["kopi", "makan", "nasi", "ayam", "soto", "bakso", "sarapan", "snack", "food"], category: "Makanan & Minuman" },
  { keywords: ["bensin", "pertalite", "pertamax", "gojek", "grab", "parkir", "tol", "ojek", "transport"], category: "Transportasi" },
  { keywords: ["token", "listrik", "pln", "wifi", "internet", "kuota", "pulsa", "air", "pdam"], category: "Tagihan & Utilitas" },
  { keywords: ["shopee", "tokopedia", "indomaret", "alfamart", "belanja", "baju", "kaos"], category: "Belanja" },
  { keywords: ["obat", "apotek", "klinik", "dokter", "vitamin"], category: "Kesehatan" },
  { keywords: ["game", "steam", "nonton", "bioskop", "ngopi", "nongkrong"], category: "Hiburan" },
  { keywords: ["gaji", "bonus", "freelance", "project", "komisi", "thr"], category: "Gaji & Pemasukan" },
];

export default function SmartTransactionHelper({
  notes,
  currentAmount,
  history = [],
  onSelectAmount,
  onSelectCategory,
}: Props) {
  const suggestedCategory = useMemo(() => {
    const cleanNote = notes.trim().toLowerCase();
    if (!cleanNote) return null;

    // 1. Cek kecocokan catatan dari riwayat transaksi user
    const historyMatch = history.find((item) => {
      if (!item.notes || !item.category) return false;
      const hNote = item.notes.trim().toLowerCase();
      return hNote.length >= 2 && (cleanNote.includes(hNote) || hNote.includes(cleanNote));
    });
    if (historyMatch?.category) {
      return { category: historyMatch.category, source: "riwayat" as const };
    }

    // 2. Fallback ke kata kunci umum
    const kwMatch = KEYWORD_CATEGORY_MAP.find((entry) =>
      entry.keywords.some((kw) => cleanNote.includes(kw))
    );
    if (kwMatch) {
      return { category: kwMatch.category, source: "catatan" as const };
    }

    return null;
  }, [notes, history]);

  return (
    <div className="space-y-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Tambah Cepat Nominal
        </span>
        <span className="text-[10px] text-gray-400 dark:text-gray-500">
          Klik untuk menambahkan ke nominal aktif
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onSelectAmount((currentAmount || 0) + preset)}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition tabular-nums cursor-pointer"
          >
            +Rp {preset.toLocaleString("id-ID")}
          </button>
        ))}

        {currentAmount > 0 && (
          <button
            type="button"
            onClick={() => onSelectAmount(0)}
            className="px-2.5 py-1 rounded-lg text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {suggestedCategory && (
        <div className="pt-2 border-t border-gray-200/80 dark:border-gray-700/70 flex items-center justify-between gap-2 text-xs">
          <span className="text-gray-600 dark:text-gray-300 truncate">
            Saran kategori ({suggestedCategory.source}):{" "}
            <strong className="text-gray-900 dark:text-white">
              {suggestedCategory.category}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => onSelectCategory(suggestedCategory.category)}
            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold shrink-0 transition cursor-pointer"
          >
            Pakai
          </button>
        </div>
      )}
    </div>
  );
}