"use client";

import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import DeleteButton from "./DeleteButton";

type Transaction = {
  id: string;
  date: string;
  time?: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  notes: string;
  wallet?: string;
  location?: string;
};

type Props = {
  transaction: Transaction;
  categoryIcon: string;
  onDelete: (formData: FormData) => Promise<void>;
  onUpdate: (formData: FormData) => Promise<void>;
};

const DISPLAY_TIMEZONE = "Asia/Jakarta";

function normalizeTimeHHmm(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(".", ":");
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(cleaned);
  if (!match) return "";
  return `${match[1]}:${match[2]}`;
}

function parseDateTimeParts(
  dateStr: string,
  explicitTime?: string
): {
  dateOnly: string;
  timeOnly: string;
  dateObj: Date | null;
} {
  const raw = (dateStr || "").trim();
  const propTime = normalizeTimeHHmm(explicitTime);

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (dateOnlyMatch) {
    const y = Number(dateOnlyMatch[1]);
    const m = Number(dateOnlyMatch[2]);
    const d = Number(dateOnlyMatch[3]);
    return {
      dateOnly: `${dateOnlyMatch[1]}-${dateOnlyMatch[2]}-${dateOnlyMatch[3]}`,
      timeOnly: propTime,
      dateObj: new Date(Date.UTC(y, m - 1, d, 12, 0, 0)),
    };
  }

  const flexibleDateTimeMatch =
    /^(\d{4})-(\d{2})-(\d{2})[T\s]+([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/i.exec(
      raw
    );
  if (flexibleDateTimeMatch) {
    const y = Number(flexibleDateTimeMatch[1]);
    const m = Number(flexibleDateTimeMatch[2]);
    const d = Number(flexibleDateTimeMatch[3]);
    const hh = flexibleDateTimeMatch[4];
    const mm = flexibleDateTimeMatch[5];
    const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);

    if (!hasTimezone) {
      return {
        dateOnly: `${flexibleDateTimeMatch[1]}-${flexibleDateTimeMatch[2]}-${flexibleDateTimeMatch[3]}`,
        timeOnly: propTime || `${hh}:${mm}`,
        dateObj: new Date(Date.UTC(y, m - 1, d, 12, 0, 0)),
      };
    }
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return {
      dateOnly: raw.slice(0, 10),
      timeOnly: propTime,
      dateObj: null,
    };
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DISPLAY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(parsed);

  const map = Object.fromEntries(
    parts.filter((p) => p.type !== "literal").map((p) => [p.type, p.value])
  );

  return {
    dateOnly: `${map.year}-${map.month}-${map.day}`,
    timeOnly: propTime || `${map.hour}:${map.minute}`,
    dateObj: parsed,
  };
}

export default function TransactionDetail({
  transaction: t,
  categoryIcon,
  onDelete,
  onUpdate,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const [isSelectingMode, setIsSelectingMode] = useState(false);
  const [isSelected, setIsSelected] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function handleStartMode() {
      setIsSelectingMode(true);
    }
    function handleReset() {
      setIsSelectingMode(false);
      setIsSelected(false);
    }

    window.addEventListener("tx-start-select-mode", handleStartMode);
    window.addEventListener("tx-reset-select", handleReset);

    return () => {
      window.removeEventListener("tx-start-select-mode", handleStartMode);
      window.removeEventListener("tx-reset-select", handleReset);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        setIsEditing(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  function handlePressStart() {
    if (isSelectingMode) return;
    pressTimer.current = setTimeout(() => {
      setIsSelectingMode(true);
      setIsSelected(true);
      window.dispatchEvent(new CustomEvent("tx-start-select-mode"));
      window.dispatchEvent(new CustomEvent("tx-select", { detail: t.id }));
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(40);
      }
    }, 400);
  }

  function handlePressEnd() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  }

  function handleClick() {
    if (isSelectingMode) {
      const newState = !isSelected;
      setIsSelected(newState);
      window.dispatchEvent(new CustomEvent("tx-select", { detail: t.id }));
    } else {
      setIsOpen(true);
    }
  }

  useEffect(() => {
    return () => {
      if (pressTimer.current) clearTimeout(pressTimer.current);
    };
  }, []);

  const formatRupiah = (n: number) => {
    const sign = n < 0 ? "-" : "";
    return sign + "Rp " + Math.abs(n).toLocaleString("id-ID");
  };

  const parsedParts = parseDateTimeParts(t.date, t.time);

  const formatTanggal = (dateStr: string, explicitTime?: string) => {
    const info = parseDateTimeParts(dateStr, explicitTime);
    if (!info.dateObj) return dateStr;

    const dateFormatted = info.dateObj.toLocaleDateString("id-ID", {
      timeZone: DISPLAY_TIMEZONE,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    if (!info.timeOnly) return dateFormatted;

    return `${dateFormatted} · ${info.timeOnly}`;
  };

  async function handleEditSubmit(formData: FormData) {
    setIsPending(true);
    try {
      await onUpdate(formData);
      toast.success("Transaksi berhasil diupdate");
      setIsEditing(false);
      setIsOpen(false);
    } catch {
      toast.error("Gagal update transaksi");
    } finally {
      setIsPending(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition";

  return (
    <>
      <li
        onMouseDown={handlePressStart}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
        onClick={handleClick}
        onContextMenu={(e) => e.preventDefault()}
        className={`px-4 py-3 flex items-center gap-3 cursor-pointer select-none transition-colors ${
          isSelected
            ? "bg-red-50/90 dark:bg-red-950/30"
            : "hover:bg-gray-50 dark:hover:bg-gray-800/50 active:bg-gray-100 dark:active:bg-gray-800"
        }`}
      >
        {isSelectingMode && (
          <div
            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              isSelected
                ? "bg-red-600 border-red-600"
                : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            }`}
          >
            {isSelected && (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </div>
        )}

        <div className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200/70 dark:border-gray-700/70 flex items-center justify-center text-base shrink-0">
          {categoryIcon}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm truncate text-gray-900 dark:text-gray-100">
            {t.category}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {t.notes || (t.type === "income" ? "Pemasukan" : "Pengeluaran")}
          </p>
        </div>

        <p
          className={`text-sm font-bold whitespace-nowrap tabular-nums tracking-tight ${
            t.type === "income"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {t.type === "income" ? "+" : "-"}
          {formatRupiah(t.amount)}
        </p>
      </li>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail transaksi ${t.category}`}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => {
              setIsOpen(false);
              setIsEditing(false);
            }}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {!isEditing ? (
              <>
                <div className="text-center mb-5">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-gray-100 dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700/80 flex items-center justify-center text-2xl mb-3">
                    {categoryIcon}
                  </div>
                  <h3 className="text-base font-bold tracking-tight text-gray-900 dark:text-gray-100">
                    {t.category}
                  </h3>
                  <p
                    className={`text-2xl font-bold mt-1 tabular-nums tracking-tight ${
                      t.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatRupiah(t.amount)}
                  </p>
                </div>

                <div className="space-y-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 rounded-2xl p-4 mb-5 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">Dompet</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {t.wallet || "-"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">Waktu</span>
                    <span className="font-medium text-right text-gray-900 dark:text-gray-100">
                      {formatTanggal(t.date, t.time)}
                    </span>
                  </div>
                  <div className="flex flex-col pt-1">
                    <span className="text-gray-500 dark:text-gray-400 mb-0.5">Catatan</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {t.notes || "-"}
                    </span>
                  </div>
                  {t.location && (
                    <div className="flex flex-col border-t border-gray-200 dark:border-gray-700 pt-2.5 mt-1">
                      <span className="text-gray-500 dark:text-gray-400 mb-0.5">Lokasi</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {t.location}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 font-semibold text-sm text-gray-900 dark:text-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <div className="flex-1">
                    <DeleteButton
                      id={t.id}
                      category={t.category}
                      action={async (fd) => {
                        setIsOpen(false);
                        await onDelete(fd);
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <form ref={formRef} action={handleEditSubmit} className="space-y-3.5">
                <input type="hidden" name="id" value={t.id} />
                <h3 className="font-bold text-base tracking-tight text-gray-900 dark:text-gray-100">
                  Edit Transaksi
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      name="type"
                      value="expense"
                      defaultChecked={t.type === "expense"}
                      className="peer sr-only"
                    />
                    <div className="rounded-xl border border-gray-300 dark:border-gray-700 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 peer-checked:bg-red-600 peer-checked:border-red-600 peer-checked:text-white transition">
                      ↓ Keluar
                    </div>
                  </label>
                  <label className="cursor-pointer">
                    <input
                      type="radio"
                      name="type"
                      value="income"
                      defaultChecked={t.type === "income"}
                      className="peer sr-only"
                    />
                    <div className="rounded-xl border border-gray-300 dark:border-gray-700 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 peer-checked:bg-emerald-600 peer-checked:border-emerald-600 peer-checked:text-white transition">
                      ↑ Masuk
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    name="date"
                    type="date"
                    defaultValue={parsedParts.dateOnly}
                    required
                    className={`${inputClass} tabular-nums`}
                  />
                  <input
                    name="time"
                    type="time"
                    defaultValue={parsedParts.timeOnly || "00:00"}
                    required
                    className={`${inputClass} tabular-nums`}
                  />
                </div>

                <input
                  name="amount"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={t.amount}
                  required
                  placeholder="Jumlah"
                  className={`${inputClass} tabular-nums`}
                />
                <input
                  name="category"
                  defaultValue={t.category}
                  required
                  placeholder="Kategori"
                  className={inputClass}
                />
                <input
                  name="wallet"
                  defaultValue={t.wallet || "Tunai"}
                  required
                  placeholder="Dompet"
                  className={inputClass}
                />
                <input
                  name="notes"
                  defaultValue={t.notes}
                  placeholder="Catatan"
                  className={inputClass}
                />
                <input
                  name="location"
                  defaultValue={t.location || ""}
                  placeholder="Lokasi"
                  className={inputClass}
                />

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 font-semibold text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                  >
                    {isPending ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}