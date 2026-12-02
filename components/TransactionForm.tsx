"use client";

import { toast } from "sonner";
import { useRef, useTransition, useState, useMemo, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import AmountInput from "./AmountInput";
import CategoryModal from "./CategoryModal";
import WalletModal from "./WalletModal";

type Category = { id: string; name: string; type: "income" | "expense" | "both" };
type Wallet = { id: string; name: string };

type Props = {
  action: (formData: FormData) => Promise<void>;
  categories: Category[];
  wallets: Wallet[];
  onAddCategory: (name: string, type: "income" | "expense") => Promise<void>;
  onEditCategory: (id: string, name: string, type: "income" | "expense") => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onAddWallet: (name: string) => Promise<void>;
  onEditWallet: (id: string, name: string) => Promise<void>;
  onDeleteWallet: (id: string) => Promise<void>;
};

const QUICK_PRESETS = [10000, 20000, 50000, 100000];

const KEYWORD_CATEGORY_MAP: {
  keywords: string[];
  hints: string[];
}[] = [
  {
    keywords: ["kopi", "makan", "nasi", "ayam", "soto", "bakso", "sarapan", "snack", "food", "warteg"],
    hints: ["makan", "food", "kopi", "kuliner"],
  },
  {
    keywords: ["bensin", "pertalite", "pertamax", "gojek", "grab", "parkir", "tol", "ojek", "transport"],
    hints: ["transport", "bensin", "ojek"],
  },
  {
    keywords: ["token", "listrik", "pln", "wifi", "internet", "kuota", "pulsa", "air", "pdam", "tagihan"],
    hints: ["tagihan", "listrik", "internet", "air"],
  },
  {
    keywords: ["shopee", "tokopedia", "indomaret", "alfamart", "belanja", "baju", "kaos"],
    hints: ["belanja", "shop"],
  },
  {
    keywords: ["obat", "apotek", "klinik", "dokter", "vitamin", "kesehatan"],
    hints: ["kesehatan", "obat", "dokter"],
  },
  {
    keywords: ["game", "steam", "nonton", "bioskop", "ngopi", "nongkrong", "hiburan"],
    hints: ["hiburan", "nonton", "game"],
  },
  {
    keywords: ["gaji", "bonus", "freelance", "project", "komisi", "thr", "salary"],
    hints: ["gaji", "salary", "bonus"],
  },
];

function getInitialDateTime() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return { date, time: `${hh}:${mm}` };
}

const emptySubscribe = () => () => {};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="w-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900 text-white font-semibold py-2.5 rounded-xl transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center cursor-pointer"
    >
      {pending ? "Menyimpan..." : "Simpan Transaksi"}
    </button>
  );
}

export default function TransactionForm({
  action,
  categories,
  wallets,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onAddWallet,
  onEditWallet,
  onDeleteWallet,
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [, startTransition] = useTransition();
  const [formKey, setFormKey] = useState(0);

  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [currentDate, setCurrentDate] = useState(() => getInitialDateTime().date);
  const [currentTime, setCurrentTime] = useState(() => getInitialDateTime().time);

  const [selectedType, setSelectedType] = useState<"expense" | "income">("expense");
  const [notesValue, setNotesValue] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedWallet, setSelectedWallet] = useState("");
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  const suggestedCategoryName = useMemo(() => {
    const cleanNote = notesValue.trim().toLowerCase();
    if (!cleanNote) return null;

    const availableForType = categories.filter(
      (c) => c.type === selectedType || c.type === "both"
    );
    if (availableForType.length === 0) return null;

    const matchedRule = KEYWORD_CATEGORY_MAP.find((rule) =>
      rule.keywords.some((kw) => cleanNote.includes(kw))
    );

    if (matchedRule) {
      const found = availableForType.find((c) =>
        matchedRule.hints.some((h) => c.name.toLowerCase().includes(h))
      );
      if (found) return found.name;
    }

    const directMatch = availableForType.find((c) =>
      cleanNote.includes(c.name.toLowerCase())
    );
    return directMatch ? directMatch.name : null;
  }, [notesValue, categories, selectedType]);

  function applyPresetAmount(delta: number, reset = false) {
    const form = formRef.current;
    if (!form) return;

    const hiddenInput = form.querySelector<HTMLInputElement>('input[name="amount"]');
    const visibleInput = form.querySelector<HTMLInputElement>(
      'input[type="text"], input[inputmode="numeric"]'
    );

    const current = Number(hiddenInput?.value || 0);
    const next = reset ? 0 : current + delta;

    if (hiddenInput) {
      hiddenInput.value = next > 0 ? String(next) : "";
    }
    if (visibleInput) {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value"
      )?.set;
      setter?.call(visibleInput, next > 0 ? String(next) : "");
      visibleInput.dispatchEvent(new Event("input", { bubbles: true }));
      visibleInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function resetFormState() {
    const fresh = getInitialDateTime();
    setFormKey((prev) => prev + 1);
    setCurrentDate(fresh.date);
    setCurrentTime(fresh.time);
    setNotesValue("");
    setSelectedCategory("");
    setSelectedWallet("");
  }

  function onSubmit(formData: FormData) {
    const amount = Number(formData.get("amount"));

    startTransition(async () => {
      try {
        await action(formData);
        toast.success("Transaksi tersimpan!", {
          description: `Rp ${amount.toLocaleString("id-ID")}`,
        });
        resetFormState();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "";
        if (message.includes("Budget")) {
          toast.error(message, { duration: 5000 });
          resetFormState();
        } else {
          toast.error("Gagal menyimpan transaksi");
        }
      }
    });
  }

  if (!isMounted) {
    return (
      <div
        aria-hidden="true"
        className="h-96 bg-gray-100 dark:bg-gray-800/80 rounded-2xl animate-pulse"
      />
    );
  }

  return (
    <>
      <form
        key={formKey}
        ref={formRef}
        action={onSubmit}
        className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-4 bg-red-600 rounded-full" />
            <h2 className="font-semibold text-sm tracking-tight">Tambah Transaksi</h2>
          </div>
          <span className="text-[11px] text-gray-400 dark:text-gray-500">
            * Wajib diisi
          </span>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
              Tanggal <span className="text-red-500">*</span>
            </label>
            <input
              name="date"
              type="date"
              required
              value={currentDate}
              onChange={(e) => setCurrentDate(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500 transition"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
              Jam <span className="text-red-500">*</span>
            </label>
            <input
              name="time"
              type="time"
              required
              value={currentTime}
              onChange={(e) => setCurrentTime(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500 transition"
            />
          </div>
        </div>

        {/* Tipe */}
        <div>
          <span className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
            Tipe <span className="text-red-500">*</span>
          </span>
          <input type="hidden" name="type" value={selectedType} />
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 dark:bg-gray-800/80 p-1">
            <button
              type="button"
              onClick={() => {
                setSelectedType("expense");
                setSelectedCategory("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                selectedType === "expense"
                  ? "bg-red-600 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              ↓ Keluar
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedType("income");
                setSelectedCategory("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                selectedType === "income"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              ↑ Masuk
            </button>
          </div>
        </div>

        {/* Nominal + Preset Cepat */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1 block">
            Nominal <span className="text-red-500">*</span>
          </label>
          <AmountInput name="amount" required autoFocus />
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyPresetAmount(preset)}
                className="px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition tabular-nums cursor-pointer"
              >
                +Rp {preset.toLocaleString("id-ID")}
              </button>
            ))}
            <button
              type="button"
              onClick={() => applyPresetAmount(0, true)}
              className="px-2 py-1 rounded-lg text-[11px] font-medium text-gray-500 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Kategori + Saran Otomatis */}
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
            Kategori <span className="text-red-500">*</span>
          </label>
          <input type="hidden" name="category" value={selectedCategory} />
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-left flex justify-between items-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
              selectedCategory
                ? "border-red-500 bg-red-50/80 dark:bg-red-950/25 text-red-700 dark:text-red-300 font-medium"
                : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-500 dark:text-gray-400 hover:border-gray-400"
            }`}
          >
            <span>{selectedCategory || "Pilih Kategori..."}</span>
            <span className="text-xs opacity-60">▼</span>
          </button>

          {suggestedCategoryName && selectedCategory !== suggestedCategoryName && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3 py-2 text-xs">
              <span className="text-amber-900 dark:text-amber-200 truncate">
                Saran kategori: <strong>{suggestedCategoryName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedCategory(suggestedCategoryName)}
                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 text-white text-[11px] font-semibold shrink-0 transition cursor-pointer"
              >
                Pakai
              </button>
            </div>
          )}
        </div>

        {/* Sumber Dana */}
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
            Sumber Dana <span className="text-red-500">*</span>
          </label>
          <input type="hidden" name="wallet" value={selectedWallet} />
          <button
            type="button"
            onClick={() => setIsWalletModalOpen(true)}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-left flex justify-between items-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
              selectedWallet
                ? "border-red-500 bg-red-50/80 dark:bg-red-950/25 text-red-700 dark:text-red-300 font-medium"
                : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-500 dark:text-gray-400 hover:border-gray-400"
            }`}
          >
            <span>{selectedWallet || "Pilih Dompet..."}</span>
            <span className="text-xs opacity-60">▼</span>
          </button>
        </div>

        {/* Catatan */}
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
            Catatan <span className="text-gray-400 dark:text-gray-500 font-normal">(opsional)</span>
          </label>
          <input
            name="notes"
            value={notesValue}
            onChange={(e) => setNotesValue(e.target.value)}
            placeholder="Misal: Makan siang"
            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-900 dark:text-gray-100 placeholder-gray-400 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition"
          />
        </div>

        {/* Lokasi */}
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 block">
            Lokasi <span className="text-gray-400 dark:text-gray-500 font-normal">(opsional)</span>
          </label>
          <input
            name="location"
            placeholder="Misal: Warteg Bahari"
            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/60 text-gray-900 dark:text-gray-100 placeholder-gray-400 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition"
          />
        </div>

        <SubmitButton disabled={!selectedCategory || !selectedWallet} />
      </form>

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        activeType={selectedType}
        onSelect={(name) => setSelectedCategory(name)}
        onAdd={onAddCategory}
        onEdit={onEditCategory}
        onDelete={onDeleteCategory}
      />

      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        wallets={wallets}
        onSelect={(name) => setSelectedWallet(name)}
        onAdd={onAddWallet}
        onEdit={onEditWallet}
        onDelete={onDeleteWallet}
      />
    </>
  );
}