"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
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

type Operator = "+" | "-" | "×" | "÷";

const FAST_CHIPS = [10000, 15000, 25000, 50000, 100000];
const MAX_DIGITS = 12;

function sanitizeDigits(raw: string): string {
  const onlyDigits = raw.replace(/\D/g, "");
  const trimmed = onlyDigits.replace(/^0+/, "");
  if (!trimmed) return "0";
  return trimmed.slice(0, MAX_DIGITS);
}

function computeCalc(left: number, op: Operator, right: number): number {
  switch (op) {
    case "+":
      return left + right;
    case "-":
      return Math.max(0, left - right);
    case "×":
      return left * right;
    case "÷":
      if (right === 0) return left;
      return Math.round(left / right);
  }
}

export default function QuickTransactionFAB({ categories, wallets }: Props) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [wallet, setWallet] = useState<string>(wallets[0]?.name || "Tunai");
  const [notes, setNotes] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const [showKeypad, setShowKeypad] = useState<boolean>(true);
  const [calcCurrentStr, setCalcCurrentStr] = useState<string>("0");
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);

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

  function resetCalculatorState(nextAmountStr = "") {
    const clean = sanitizeDigits(nextAmountStr);
    setCalcCurrentStr(clean);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
  }

  function openModal() {
    setShowKeypad(true);
    resetCalculatorState(amount);
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    resetCalculatorState("");
    requestAnimationFrame(() => {
      triggerBtnRef.current?.focus();
    });
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          closeModal();
        } else {
          openModal();
        }
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        closeModal();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (!open) return;
    if (!showKeypad) {
      const timer = setTimeout(() => {
        amountInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, showKeypad]);

  function commitAmountValue(nextNum: number) {
    const safe = Math.max(0, Math.round(nextNum));
    const sanitized = sanitizeDigits(String(safe));
    setAmount(sanitized === "0" ? "" : sanitized);
  }

  function handleManualInputChange(raw: string) {
    const clean = sanitizeDigits(raw);
    setAmount(clean === "0" ? "" : clean);
    setCalcCurrentStr(clean);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
  }

  function handleChipAdd(chip: number) {
    const currentBase = Number(amount.replace(/\D/g, "")) || 0;
    const nextNum = currentBase + chip;
    const sanitized = sanitizeDigits(String(nextNum));
    setAmount(sanitized === "0" ? "" : sanitized);
    setCalcCurrentStr(sanitized);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
  }

  function handleDigitAppend(suffix: string) {
    if (waitingForOperand) {
      const next = sanitizeDigits(suffix);
      setCalcCurrentStr(next);
      setWaitingForOperand(false);
      if (accumulator !== null && operator !== null) {
        commitAmountValue(computeCalc(accumulator, operator, Number(next)));
      } else {
        commitAmountValue(Number(next));
      }
      return;
    }

    if (calcCurrentStr === "0" && /^0+$/.test(suffix)) {
      setCalcCurrentStr("0");
      if (accumulator !== null && operator !== null) {
        commitAmountValue(computeCalc(accumulator, operator, 0));
      } else {
        commitAmountValue(0);
      }
      return;
    }

    const base = calcCurrentStr === "0" ? "" : calcCurrentStr;
    const next = sanitizeDigits(base + suffix);
    setCalcCurrentStr(next);

    const numVal = Number(next);
    if (accumulator !== null && operator !== null) {
      commitAmountValue(computeCalc(accumulator, operator, numVal));
    } else {
      commitAmountValue(numVal);
    }
  }

  function handleBackspace() {
    if (waitingForOperand) return;
    if (calcCurrentStr.length <= 1) {
      setCalcCurrentStr("0");
      if (accumulator !== null && operator !== null) {
        commitAmountValue(computeCalc(accumulator, operator, 0));
      } else {
        commitAmountValue(0);
      }
      return;
    }
    const next = calcCurrentStr.slice(0, -1) || "0";
    setCalcCurrentStr(next);
    const numVal = Number(next);
    if (accumulator !== null && operator !== null) {
      commitAmountValue(computeCalc(accumulator, operator, numVal));
    } else {
      commitAmountValue(numVal);
    }
  }

  function handleClearKeypad() {
    setCalcCurrentStr("0");
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    setAmount("");
  }

  function handleOperator(nextOp: Operator) {
    const inputVal = Number(calcCurrentStr) || 0;

    if (accumulator === null) {
      setAccumulator(inputVal);
      setCalcCurrentStr("0");
    } else if (operator && !waitingForOperand) {
      const result = computeCalc(accumulator, operator, inputVal);
      const cleanResult = sanitizeDigits(String(result));
      setAccumulator(Number(cleanResult));
      setCalcCurrentStr("0");
      commitAmountValue(Number(cleanResult));
    } else {
      setCalcCurrentStr("0");
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  }

  function handleEquals() {
    if (accumulator === null || operator === null) return;
    const rightVal = waitingForOperand ? accumulator : Number(calcCurrentStr) || 0;
    const result = computeCalc(accumulator, operator, rightVal);
    const cleanResult = sanitizeDigits(String(result));

    setCalcCurrentStr(cleanResult);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    commitAmountValue(Number(cleanResult));
  }

  const calcPreview = useMemo(() => {
    const rightVal = Number(calcCurrentStr) || 0;
    if (accumulator !== null && operator !== null) {
      if (waitingForOperand) return accumulator;
      return computeCalc(accumulator, operator, rightVal);
    }
    return rightVal;
  }, [accumulator, operator, calcCurrentStr, waitingForOperand]);

  const expressionText =
    accumulator !== null && operator !== null
      ? `${accumulator.toLocaleString("id-ID")} ${operator} ${
          waitingForOperand ? "0" : Number(calcCurrentStr).toLocaleString("id-ID")
        }`
      : null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/\D/g, ""));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Masukkan nominal transaksi yang lebih dari Rp 0");
      if (!showKeypad) {
        amountInputRef.current?.focus();
      }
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
        resetCalculatorState("");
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

  const numBtnClass =
    "h-11 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-bold text-sm tabular-nums hover:bg-gray-50 dark:hover:bg-gray-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

  const opBtnClass =
    "h-11 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-gray-100/90 dark:bg-gray-800/90 text-gray-800 dark:text-gray-200 font-bold text-sm hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

  return (
    <>
      <button
        ref={triggerBtnRef}
        type="button"
        onClick={openModal}
        aria-label="Catat transaksi cepat (Ctrl+K)"
        className="fixed bottom-20 lg:bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white px-4 py-3 shadow-[0_10px_28px_-8px_rgba(220,38,38,0.6)] ring-1 ring-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 motion-reduce:transition-none transition cursor-pointer"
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
          data-no-swipe="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={closeModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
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

            <form onSubmit={handleSave} className="space-y-3.5">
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

              <div className="rounded-2xl bg-gray-50 dark:bg-gray-950/70 border border-gray-200/90 dark:border-gray-800 px-4 py-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={amountInputId}
                    className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    Nominal
                  </label>
                  <button
                    type="button"
                    aria-pressed={showKeypad}
                    onClick={() => setShowKeypad((prev) => !prev)}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700 dark:text-gray-200 hover:border-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                  >
                    {showKeypad ? "Mode Keyboard HP" : "Buka Kalkulator Mini"}
                  </button>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-base font-semibold text-gray-500 dark:text-gray-400">
                    Rp
                  </span>
                  <input
                    ref={amountInputRef}
                    id={amountInputId}
                    type="text"
                    readOnly={showKeypad}
                    inputMode={showKeypad ? "none" : "numeric"}
                    value={formattedPreview}
                    onChange={(e) => handleManualInputChange(e.target.value)}
                    placeholder="0"
                    className={`w-full bg-transparent text-2xl font-bold tracking-tight tabular-nums text-gray-900 dark:text-white focus:outline-none ${accentClasses.ring}`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {FAST_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleChipAdd(chip)}
                      className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-[11px] font-medium tabular-nums text-gray-700 dark:text-gray-200 hover:border-gray-400 dark:hover:border-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                    >
                      +{chip / 1000}rb
                    </button>
                  ))}
                  {numericPreview > 0 && (
                    <button
                      type="button"
                      onClick={handleClearKeypad}
                      className="px-2 py-1 text-[11px] font-medium text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                {showKeypad && (
                  <div className="pt-1 space-y-2 select-none border-t border-gray-200/70 dark:border-gray-800/80">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 px-3 py-1.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                          Kalkulator Mini
                        </p>
                        <p className="text-[11px] font-mono text-gray-600 dark:text-gray-300 truncate tabular-nums">
                          {expressionText
                            ? `${expressionText} =`
                            : `Angka: ${Number(calcCurrentStr).toLocaleString("id-ID")}`}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-gray-900 dark:text-gray-100 tabular-nums shrink-0">
                        Rp {calcPreview.toLocaleString("id-ID")}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      <button type="button" onClick={() => handleDigitAppend("7")} className={numBtnClass}>
                        7
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("8")} className={numBtnClass}>
                        8
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("9")} className={numBtnClass}>
                        9
                      </button>
                      <button
                        type="button"
                        aria-label="Bagi"
                        onClick={() => handleOperator("÷")}
                        className={`${opBtnClass} ${
                          operator === "÷" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                        }`}
                      >
                        ÷
                      </button>

                      <button type="button" onClick={() => handleDigitAppend("4")} className={numBtnClass}>
                        4
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("5")} className={numBtnClass}>
                        5
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("6")} className={numBtnClass}>
                        6
                      </button>
                      <button
                        type="button"
                        aria-label="Kali"
                        onClick={() => handleOperator("×")}
                        className={`${opBtnClass} ${
                          operator === "×" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                        }`}
                      >
                        ×
                      </button>

                      <button type="button" onClick={() => handleDigitAppend("1")} className={numBtnClass}>
                        1
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("2")} className={numBtnClass}>
                        2
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("3")} className={numBtnClass}>
                        3
                      </button>
                      <button
                        type="button"
                        aria-label="Kurang"
                        onClick={() => handleOperator("-")}
                        className={`${opBtnClass} ${
                          operator === "-" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                        }`}
                      >
                        −
                      </button>

                      <button type="button" onClick={() => handleDigitAppend("0")} className={numBtnClass}>
                        0
                      </button>
                      <button type="button" onClick={() => handleDigitAppend("00")} className={numBtnClass}>
                        00
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDigitAppend("000")}
                        className={`${numBtnClass} text-red-600 dark:text-red-400`}
                      >
                        000
                      </button>
                      <button
                        type="button"
                        aria-label="Tambah"
                        onClick={() => handleOperator("+")}
                        className={`${opBtnClass} ${
                          operator === "+" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                        }`}
                      >
                        +
                      </button>

                      <button
                        type="button"
                        onClick={handleClearKeypad}
                        className="h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                      >
                        C
                      </button>
                      <button
                        type="button"
                        aria-label="Hapus satu digit"
                        onClick={handleBackspace}
                        className="h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                      >
                        ⌫
                      </button>
                      <button
                        type="button"
                        disabled={!operator}
                        onClick={handleEquals}
                        className="col-span-2 h-10 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 disabled:opacity-40 text-xs font-bold tracking-tight hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        {operator ? "= Hitung Hasil" : "Kalkulator (+ − × ÷)"}
                      </button>
                    </div>
                  </div>
                )}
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