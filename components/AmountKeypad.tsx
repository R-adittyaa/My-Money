"use client";

import { useMemo, useState } from "react";

type Operator = "+" | "-" | "×" | "÷";

type Props = {
  value: number;
  onChange: (nextValue: number) => void;
  onConfirm?: () => void;
  maxDigits?: number;
};

function sanitizeDigits(raw: string, maxDigits: number): string {
  const onlyDigits = raw.replace(/\D/g, "");
  const trimmed = onlyDigits.replace(/^0+/, "");
  if (!trimmed) return "0";
  return trimmed.slice(0, maxDigits);
}

function compute(left: number, op: Operator, right: number): number {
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

export default function AmountKeypad({
  value,
  onChange,
  onConfirm,
  maxDigits = 12,
}: Props) {
  const [currentStr, setCurrentStr] = useState<string>(() =>
    value > 0 ? String(Math.round(value)) : "0"
  );
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);

  const previewResult = useMemo(() => {
    const rightVal = Number(currentStr) || 0;
    if (accumulator !== null && operator !== null && !waitingForOperand) {
      return compute(accumulator, operator, rightVal);
    }
    return rightVal;
  }, [accumulator, operator, currentStr, waitingForOperand]);

  function pushValue(nextNum: number) {
    const safe = Math.max(0, Math.round(nextNum));
    onChange(safe);
  }

  function handleDigitAppend(suffix: string) {
    if (waitingForOperand) {
      const next = sanitizeDigits(suffix, maxDigits);
      setCurrentStr(next);
      setWaitingForOperand(false);
      if (accumulator !== null && operator !== null) {
        pushValue(compute(accumulator, operator, Number(next)));
      } else {
        pushValue(Number(next));
      }
      return;
    }

    // Jika masih 0 dan menekan 0 / 00 / 000, tetap 0
    if (currentStr === "0" && /^0+$/.test(suffix)) {
      setCurrentStr("0");
      pushValue(accumulator !== null && operator ? compute(accumulator, operator, 0) : 0);
      return;
    }

    const base = currentStr === "0" ? "" : currentStr;
    const next = sanitizeDigits(base + suffix, maxDigits);
    setCurrentStr(next);

    const numVal = Number(next);
    if (accumulator !== null && operator !== null) {
      pushValue(compute(accumulator, operator, numVal));
    } else {
      pushValue(numVal);
    }
  }

  function handleBackspace() {
    if (waitingForOperand) return;
    if (currentStr.length <= 1) {
      setCurrentStr("0");
      pushValue(accumulator !== null && operator ? compute(accumulator, operator, 0) : 0);
      return;
    }
    const next = currentStr.slice(0, -1) || "0";
    setCurrentStr(next);
    const numVal = Number(next);
    if (accumulator !== null && operator !== null) {
      pushValue(compute(accumulator, operator, numVal));
    } else {
      pushValue(numVal);
    }
  }

  function handleClear() {
    setCurrentStr("0");
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    pushValue(0);
  }

  function handleOperator(nextOp: Operator) {
    const inputVal = Number(currentStr) || 0;

    if (accumulator === null) {
      setAccumulator(inputVal);
    } else if (operator && !waitingForOperand) {
      const result = compute(accumulator, operator, inputVal);
      setAccumulator(result);
      setCurrentStr(String(result));
      pushValue(result);
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  }

  function handleEquals() {
    if (accumulator === null || operator === null) {
      onConfirm?.();
      return;
    }

    const inputVal = waitingForOperand ? accumulator : Number(currentStr) || 0;
    const result = compute(accumulator, operator, inputVal);
    const nextStr = sanitizeDigits(String(result), maxDigits);

    setCurrentStr(nextStr);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    pushValue(Number(nextStr));
  }

  const expressionText =
    accumulator !== null && operator !== null
      ? `${accumulator.toLocaleString("id-ID")} ${operator} ${
          waitingForOperand ? "..." : Number(currentStr).toLocaleString("id-ID")
        }`
      : null;

  const numBtnClass =
    "h-12 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-bold text-base tabular-nums hover:bg-gray-50 dark:hover:bg-gray-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

  const opBtnClass =
    "h-12 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-gray-100/90 dark:bg-gray-800/90 text-gray-800 dark:text-gray-200 font-bold text-base hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

  return (
    <div
      data-no-swipe="true"
      className="rounded-2xl border border-gray-200/90 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-950/80 p-3 space-y-2.5 select-none"
    >
      {/* Bar ekspresi & hasil live kalkulator */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 dark:text-gray-500">
            {expressionText ? "Hitung Nominal" : "Nominal Aktif"}
          </p>
          <p className="text-xs font-mono text-gray-600 dark:text-gray-300 truncate tabular-nums">
            {expressionText ?? `Rp ${previewResult.toLocaleString("id-ID")}`}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 dark:text-gray-500">
            Hasil
          </p>
          <p className="text-sm font-bold text-red-600 dark:text-red-400 tabular-nums">
            Rp {previewResult.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Grid 4 kolom: angka + operator kalkulator */}
      <div className="grid grid-cols-4 gap-2">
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
          className={`${opBtnClass} ${operator === "÷" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""}`}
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
          className={`${opBtnClass} ${operator === "×" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""}`}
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
          className={`${opBtnClass} ${operator === "-" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""}`}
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
          className={`${opBtnClass} ${operator === "+" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""}`}
        >
          +
        </button>

        {/* Baris aksi bawah: Clear, Hapus 1 digit, dan Sama Dengan / Selesai */}
        <button
          type="button"
          onClick={handleClear}
          className="h-11 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
        >
          C
        </button>
        <button
          type="button"
          aria-label="Hapus satu digit"
          onClick={handleBackspace}
          className="h-11 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
        >
          ⌫
        </button>
        <button
          type="button"
          onClick={handleEquals}
          className="col-span-2 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold tracking-tight shadow-xs active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
        >
          {operator ? "= Hitung" : "Selesai"}
        </button>
      </div>
    </div>
  );
}