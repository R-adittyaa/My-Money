"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { createValidatedTransactionAction } from "@/lib/actions";

type CategoryOption = {
  id: string;
  name: string;
  type: "income" | "expense" | "both";
};

type WalletOption = {
  id: string;
  name: string;
};

type Props = {
  categories: CategoryOption[];
  wallets: WalletOption[];
};

const FAST_CHIPS = [10000, 15000, 25000, 50000, 100000];

export default function QuickTransactionFAB({ categories, wallets }: Props) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [wallet, setWallet] = useState<string>(wallets[0]?.name || "Tunai");
  const [notes, setNotes] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const amountInputId = useId();
  const walletSelectId = useId();
  const notesInputId = useId();
  const dialogTitleId = useId();

  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const filteredCategories = categories.filter(
    (c) => c.type === type || c.type === "both"
  );

  const activeCategory =
    category && filteredCategories.some((c) => c.name === category)
      ? category
      : filteredCategories[0]?.name || "Lainnya";

  function closeModal() {
    setOpen(false);
    requestAnimationFrame(() => {
      triggerBtnRef.current?.focus();
    });
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (!next) {
            requestAnimationFrame(() => triggerBtnRef.current?.focus());
          }
          return next;
        });
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        closeModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [open]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/\D/g, ""));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Masukkan nominal transaksi yang lebih dari Rp 0");
      amountInputRef.current?.focus();
      return;
    }

    const chosenWallet = wallet || wallets[0]?.name || "Tunai";

    startTransition(async () => {
      try {
        const now = new Date();
        const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(now.getDate()).padStart(2, "0")}`;

        await createValidatedTransactionAction({
          date,
          amount: numericAmount,
          type,
          category: activeCategory,
          wallet: chosenWallet,
          notes: notes.trim(),
        });

        toast.success("Transaksi tersimpan", {
          description: `${type === "expense" ? "-" : "+"}Rp ${numericAmount.toLocaleString(
            "id-ID"
          )} · ${activeCategory}`,
        });

        setAmount("");
        setNotes("");
        closeModal();
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Gagal menyimpan transaksi"
        );
      }
    });
  }

  const numericPreview = Number(amount.replace(/\D/g, "")) || 0;
  const formattedPreview =
    numericPreview > 0 ? numericPreview.toLocaleString("id-ID") : "";

  const accentClasses =
    type === "expense"
      ? {
          activeChip: "bg-red-600 text-white shadow-xs",
          submitBtn:
            "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500",
          ring: "focus-visible:ring-red-500",
        }
      : {
          activeChip: "bg-emerald-600 text-white shadow-xs",
          submitBtn:
            "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500",
          ring: "focus-visible:ring-emerald-500",
        };

  return (
    <>
      <button
        ref={triggerBtnRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Catat transaksi cepat (Ctrl+K)"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white px-4 py-3 shadow-[0_10px_28px_-8px_rgba(220,38,38,0.6)] ring-1 ring-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 motion-reduce:transition-none transition cursor-pointer"
      >
        <span aria-hidden="true" className="text-base leading-none font-bold">
          +
        </span>
        <span className="text-xs font-semibold tracking-tight">Catat Cepat</span>
        <kbd className="hidden sm:inline-block rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-mono text-white/90">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={closeModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-4 rounded-full ${
                    type === "expense" ? "bg-red-600" : "bg-emerald-600"
                  }`}
                />
                <h2
                  id={dialogTitleId}
                  className="text-sm font-bold tracking-tight text-gray-900 dark:text-gray-100"
                >
                  Catat Transaksi Kilat
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup jendela catat cepat"
                className="rounded-lg p-1.5 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div
                role="group"
                aria-label="Tipe transaksi"
                className="grid grid-cols-2 gap-1.5 rounded-xl bg-gray-100 dark:bg-gray-800/90 p-1"
              >
                <button
                  type="button"
                  aria-pressed={type === "expense"}
                  onClick={() => {
                    setType("expense");
                    setCategory("");
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer ${
                    type === "expense"
                      ? "bg-red-600 text-white shadow-xs"
                      : "text-gray-700 dark:text-gray-300 hover:text-gray-950 dark:hover:text-white"
                  }`}
                >
                  ↓ Pengeluaran
                </button>
                <button
                  type="button"
                  aria-pressed={type === "income"}
                  onClick={() => {
                    setType("income");
                    setCategory("");
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition cursor-pointer ${
                    type === "income"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-700 dark:text-gray-300 hover:text-gray-950 dark:hover:text-white"
                  }`}
                >
                  ↑ Pemasukan
                </button>
              </div>

              <div className="rounded-2xl bg-gray-50 dark:bg-gray-950/70 border border-gray-200/90 dark:border-gray-800 px-4 py-3">
                <label
                  htmlFor={amountInputId}
                  className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 block mb-1"
                >
                  Nominal
                </label>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-base font-semibold text-gray-500 dark:text-gray-400">
                    Rp
                  </span>
                  <input
                    ref={amountInputRef}
                    id={amountInputId}
                    type="text"
                    inputMode="numeric"
                    value={formattedPreview}
                    onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                    placeholder="0"
                    className={`w-full bg-transparent text-2xl font-bold tracking-tight tabular-nums text-gray-900 dark:text-white focus:outline-none ${accentClasses.ring}`}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {FAST_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setAmount((prev) =>
                          String((Number(prev.replace(/\D/g, "")) || 0) + chip)
                        )
                      }
                      className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-[11px] font-medium tabular-nums text-gray-700 dark:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                    >
                      +{chip / 1000}rb
                    </button>
                  ))}
                  {numericPreview > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount("")}
                      className="px-2 py-1 text-[11px] font-medium text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300 block mb-1.5">
                  Kategori
                </span>
                {filteredCategories.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Kategori default &ldquo;Lainnya&rdquo; akan dipakai.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto py-0.5">
                    {filteredCategories.map((cat) => {
                      const isSelected = activeCategory === cat.name;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setCategory(cat.name)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 ${
                            accentClasses.ring
                          } transition cursor-pointer ${
                            isSelected
                              ? accentClasses.activeChip
                              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor={walletSelectId}
                    className="text-xs font-medium text-gray-700 dark:text-gray-300 block mb-1"
                  >
                    Dompet
                  </label>
                  <select
                    id={walletSelectId}
                    value={wallet}
                    onChange={(e) => setWallet(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {wallets.length === 0 ? (
                      <option value="Tunai">Tunai</option>
                    ) : (
                      wallets.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={notesInputId}
                    className="text-xs font-medium text-gray-700 dark:text-gray-300 block mb-1"
                  >
                    Catatan <span className="text-gray-400 font-normal">(opsional)</span>
                  </label>
                  <input
                    id={notesInputId}
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Kopi, parkir..."
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending || numericPreview <= 0}
                className={`w-full rounded-xl ${accentClasses.submitBtn} disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 transition cursor-pointer`}
              >
                {isPending ? "Menyimpan..." : "Simpan Sekarang"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}