"use client";

import { toast } from "sonner";
import {
  useRef,
  useTransition,
  useState,
  useMemo,
  useEffect,
  useSyncExternalStore,
} from "react";
import { useFormStatus } from "react-dom";
import AmountInput from "./AmountInput";
import CategoryModal from "./CategoryModal";
import WalletModal from "./WalletModal";

type Category = { id: string; name: string; type: "income" | "expense" | "both" };
type Wallet = { id: string; name: string };
type Operator = "+" | "-" | "×" | "÷";

export type QuickPatternTemplate = {
  id: string;
  label: string;
  type: "expense" | "income";
  amount: number;
  category: string;
  wallet: string;
  notes: string;
  location?: string;
};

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
  onUndoLastTransaction?: (snapshot: {
    date: string;
    time: string;
    type: "expense" | "income";
    amount: number;
    category: string;
    wallet: string;
    notes: string;
    location: string;
  }) => Promise<void>;
};

const QUICK_PRESETS = [10000, 20000, 50000, 100000];
const SPLIT_CHOICES = [2, 3, 4];
const MAX_DIGITS = 15;
const SMART_TEMPLATES_STORAGE_KEY = "mymoney_smart_templates_v1";

const DEFAULT_TEMPLATES: QuickPatternTemplate[] = [
  {
    id: "tpl-kopi",
    label: "Kopi / Jajan",
    type: "expense",
    amount: 15000,
    category: "Makanan",
    wallet: "",
    notes: "Kopi / Jajan",
  },
  {
    id: "tpl-bensin",
    label: "Bensin Harian",
    type: "expense",
    amount: 20000,
    category: "Transportasi",
    wallet: "",
    notes: "Bensin",
  },
];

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
  onUndoLastTransaction,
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
  const [locationValue, setLocationValue] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedWallet, setSelectedWallet] = useState("");
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  // Keypad & mini calculator state
  const [showKeypad, setShowKeypad] = useState<boolean>(false);
  const [calcCurrentStr, setCalcCurrentStr] = useState<string>("0");
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);

  // Split / Patungan & Ongkir / Diskon state (#1)
  const [showSplitPanel, setShowSplitPanel] = useState<boolean>(false);
  const [splitPeople, setSplitPeople] = useState<number>(1);
  const [extraFee, setExtraFee] = useState<string>("");
  const [discountAmount, setDiscountAmount] = useState<string>("");
  const [splitShareFee, setSplitShareFee] = useState<boolean>(true);

  // Smart Templates state (#4)
  const [smartTemplates, setSmartTemplates] = useState<QuickPatternTemplate[]>(
    DEFAULT_TEMPLATES
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SMART_TEMPLATES_STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        setSmartTemplates(parsed.slice(0, 4));
      }
    } catch {
      // Abaikan error storage
    }
  }, []);

  function recordSmartTemplate(entry: Omit<QuickPatternTemplate, "id" | "label">) {
    const cleanLabel =
      entry.notes.trim() || entry.category.trim() || "Transaksi Cepat";
    const nextItem: QuickPatternTemplate = {
      id: `${entry.type}-${cleanLabel.toLowerCase()}-${entry.amount}`,
      label: cleanLabel.slice(0, 22),
      ...entry,
    };

    setSmartTemplates((prev) => {
      const deduped = prev.filter((item) => item.id !== nextItem.id);
      const updated = [nextItem, ...deduped].slice(0, 4);
      try {
        window.localStorage.setItem(
          SMART_TEMPLATES_STORAGE_KEY,
          JSON.stringify(updated)
        );
      } catch {
        // Abaikan error storage
      }
      return updated;
    });
  }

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

  function getVisibleAmountInput() {
    return formRef.current?.querySelector<HTMLInputElement>(
      'input[type="text"][inputmode]'
    );
  }

  function getHiddenAmountInput() {
    return formRef.current?.querySelector<HTMLInputElement>('input[name="amount"]');
  }

  function calculateFinalAmount(
    baseSubtotal: number,
    people = splitPeople,
    feeRaw = extraFee,
    discRaw = discountAmount,
    shareAdjustments = splitShareFee
  ): number {
    const safeSub = Math.max(0, Math.round(baseSubtotal));
    const safePeople = Math.max(1, Math.min(50, Math.round(people || 1)));
    const feeVal = Number(feeRaw.replace(/\D/g, "")) || 0;
    const discVal = Number(discRaw.replace(/\D/g, "")) || 0;

    const baseShare = safePeople > 1 ? Math.round(safeSub / safePeople) : safeSub;
    const netAdjustment = feeVal - discVal;
    const adjustedShare =
      safePeople > 1 && shareAdjustments
        ? Math.round(netAdjustment / safePeople)
        : netAdjustment;

    return Math.max(0, baseShare + adjustedShare);
  }

  function syncAmountInputs(nextNum: number, lockToKeypad = showKeypad) {
    const hiddenInput = getHiddenAmountInput();
    const visibleInput = getVisibleAmountInput();

    const safe = Math.max(0, Math.round(nextNum));
    if (hiddenInput) {
      hiddenInput.value = safe > 0 ? String(safe) : "";
    }
    if (visibleInput) {
      visibleInput.readOnly = lockToKeypad;
      visibleInput.inputMode = lockToKeypad ? "none" : "numeric";
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value"
      )?.set;
      setter?.call(visibleInput, safe > 0 ? safe.toLocaleString("id-ID") : "");
      visibleInput.dispatchEvent(new Event("input", { bubbles: true }));
      visibleInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function applySubtotalWithAdjustments(
    subtotal: number,
    nextPeople = splitPeople,
    nextFeeRaw = extraFee,
    nextDiscRaw = discountAmount,
    nextShareAdj = splitShareFee
  ) {
    const finalVal = calculateFinalAmount(
      subtotal,
      nextPeople,
      nextFeeRaw,
      nextDiscRaw,
      nextShareAdj
    );
    syncAmountInputs(finalVal);
  }

  function applyTemplate(tpl: QuickPatternTemplate) {
    setSelectedType(tpl.type);
    setNotesValue(tpl.notes);
    setLocationValue(tpl.location ?? "");

    const matchedCat = categories.find(
      (c) =>
        (c.type === tpl.type || c.type === "both") &&
        c.name.toLowerCase() === tpl.category.toLowerCase()
    );
    if (matchedCat) {
      setSelectedCategory(matchedCat.name);
    }

    const matchedWallet = wallets.find(
      (w) => w.name.toLowerCase() === tpl.wallet.toLowerCase()
    );
    if (matchedWallet) {
      setSelectedWallet(matchedWallet.name);
    } else if (!selectedWallet && wallets.length > 0) {
      setSelectedWallet(wallets[0].name);
    }

    setSplitPeople(1);
    setExtraFee("");
    setDiscountAmount("");
    const cleanAmount = sanitizeDigits(String(tpl.amount));
    setCalcCurrentStr(cleanAmount);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);

    requestAnimationFrame(() => {
      syncAmountInputs(tpl.amount);
    });
  }

  function setKeypadMode(active: boolean) {
    setShowKeypad(active);
    const visibleInput = getVisibleAmountInput();
    const hiddenInput = getHiddenAmountInput();

    if (visibleInput) {
      visibleInput.readOnly = active;
      visibleInput.inputMode = active ? "none" : "numeric";
      if (active) {
        visibleInput.blur();
      } else {
        requestAnimationFrame(() => visibleInput.focus());
      }
    }

    if (active) {
      const currentNum = Number(hiddenInput?.value || 0);
      setCalcCurrentStr(sanitizeDigits(String(currentNum)));
      setAccumulator(null);
      setOperator(null);
      setWaitingForOperand(false);
    }
  }

  function applyPresetAmount(delta: number, reset = false) {
    const hiddenInput = getHiddenAmountInput();
    const current = Number(hiddenInput?.value || 0);
    const next = reset ? 0 : current + delta;
    const clean = sanitizeDigits(String(next));

    setCalcCurrentStr(clean);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    if (reset) {
      setSplitPeople(1);
      setExtraFee("");
      setDiscountAmount("");
    }
    applySubtotalWithAdjustments(
      Number(clean),
      reset ? 1 : splitPeople,
      reset ? "" : extraFee,
      reset ? "" : discountAmount,
      splitShareFee
    );
  }

  function handleKeypadDigit(suffix: string) {
    if (waitingForOperand) {
      const next = sanitizeDigits(suffix);
      setCalcCurrentStr(next);
      setWaitingForOperand(false);
      const sub =
        accumulator !== null && operator !== null
          ? computeCalc(accumulator, operator, Number(next))
          : Number(next);
      applySubtotalWithAdjustments(sub);
      return;
    }

    if (calcCurrentStr === "0" && /^0+$/.test(suffix)) {
      setCalcCurrentStr("0");
      const sub =
        accumulator !== null && operator !== null
          ? computeCalc(accumulator, operator, 0)
          : 0;
      applySubtotalWithAdjustments(sub);
      return;
    }

    const base = calcCurrentStr === "0" ? "" : calcCurrentStr;
    const next = sanitizeDigits(base + suffix);
    setCalcCurrentStr(next);

    const numVal = Number(next);
    const sub =
      accumulator !== null && operator !== null
        ? computeCalc(accumulator, operator, numVal)
        : numVal;
    applySubtotalWithAdjustments(sub);
  }

  function handleKeypadBackspace() {
    if (waitingForOperand) return;
    if (calcCurrentStr.length <= 1) {
      setCalcCurrentStr("0");
      const sub =
        accumulator !== null && operator !== null
          ? computeCalc(accumulator, operator, 0)
          : 0;
      applySubtotalWithAdjustments(sub);
      return;
    }
    const next = calcCurrentStr.slice(0, -1) || "0";
    setCalcCurrentStr(next);
    const numVal = Number(next);
    const sub =
      accumulator !== null && operator !== null
        ? computeCalc(accumulator, operator, numVal)
        : numVal;
    applySubtotalWithAdjustments(sub);
  }

  function handleKeypadOperator(nextOp: Operator) {
    const inputVal = Number(calcCurrentStr) || 0;

    if (accumulator === null) {
      setAccumulator(inputVal);
      setCalcCurrentStr("0");
    } else if (operator && !waitingForOperand) {
      const result = computeCalc(accumulator, operator, inputVal);
      const cleanResult = sanitizeDigits(String(result));
      setAccumulator(Number(cleanResult));
      setCalcCurrentStr("0");
      applySubtotalWithAdjustments(Number(cleanResult));
    } else {
      setCalcCurrentStr("0");
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  }

  function handleKeypadEquals() {
    if (accumulator === null || operator === null) return;
    const rightVal = waitingForOperand ? accumulator : Number(calcCurrentStr) || 0;
    const result = computeCalc(accumulator, operator, rightVal);
    const cleanResult = sanitizeDigits(String(result));

    setCalcCurrentStr(cleanResult);
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
    applySubtotalWithAdjustments(Number(cleanResult));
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

  const activeSubtotalForSplit = useMemo(() => {
    const currentAmount = Number(getHiddenAmountInput()?.value || 0);
    return calcPreview > 0 ? calcPreview : currentAmount;
  }, [calcPreview, formKey]);

  const computedPersonalShare = useMemo(() => {
    return calculateFinalAmount(
      activeSubtotalForSplit,
      splitPeople,
      extraFee,
      discountAmount,
      splitShareFee
    );
  }, [activeSubtotalForSplit, splitPeople, extraFee, discountAmount, splitShareFee]);

  function handleApplySplitToNotes() {
    const parts: string[] = [];
    if (splitPeople > 1) {
      parts.push(
        `Patungan 1/${splitPeople} dari Rp ${activeSubtotalForSplit.toLocaleString("id-ID")}`
      );
    }
    const feeVal = Number(extraFee.replace(/\D/g, "")) || 0;
    const discVal = Number(discountAmount.replace(/\D/g, "")) || 0;
    if (feeVal > 0) parts.push(`+ongkir/admin Rp ${feeVal.toLocaleString("id-ID")}`);
    if (discVal > 0) parts.push(`-diskon Rp ${discVal.toLocaleString("id-ID")}`);

    if (parts.length === 0) return;
    const summary = parts.join(", ");
    setNotesValue((prev) => (prev.trim() ? `${prev.trim()} (${summary})` : summary));
  }

  function resetFormState() {
    const fresh = getInitialDateTime();
    setFormKey((prev) => prev + 1);
    setCurrentDate(fresh.date);
    setCurrentTime(fresh.time);
    setNotesValue("");
    setLocationValue("");
    setSelectedCategory("");
    setSelectedWallet("");
    setShowKeypad(false);
    setShowSplitPanel(false);
    setSplitPeople(1);
    setExtraFee("");
    setDiscountAmount("");
    setSplitShareFee(true);
    setCalcCurrentStr("0");
    setAccumulator(null);
    setOperator(null);
    setWaitingForOperand(false);
  }

  function onSubmit(formData: FormData) {
    const amount = Number(formData.get("amount"));
    const snapshot = {
      date: String(formData.get("date") || currentDate),
      time: String(formData.get("time") || currentTime),
      type: (String(formData.get("type") || selectedType) as "expense" | "income"),
      amount,
      category: String(formData.get("category") || selectedCategory),
      wallet: String(formData.get("wallet") || selectedWallet),
      notes: String(formData.get("notes") || notesValue),
      location: String(formData.get("location") || locationValue),
    };

    startTransition(async () => {
      try {
        await action(formData);
        if (amount > 0) {
          recordSmartTemplate({
            type: snapshot.type,
            amount: snapshot.amount,
            category: snapshot.category,
            wallet: snapshot.wallet,
            notes: snapshot.notes,
            location: snapshot.location,
          });
        }

        toast.success("Transaksi tersimpan!", {
          description: `Rp ${amount.toLocaleString("id-ID")}`,
          action: onUndoLastTransaction
            ? {
                label: "Undo",
                onClick: async () => {
                  try {
                    await onUndoLastTransaction(snapshot);
                    toast.info("Transaksi dibatalkan");
                  } catch {
                    toast.error("Gagal membatalkan transaksi");
                  }
                },
              }
            : undefined,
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

  const numBtnClass =
    "h-11 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-bold text-sm tabular-nums hover:bg-gray-50 dark:hover:bg-gray-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

  const opBtnClass =
    "h-11 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-gray-100/90 dark:bg-gray-800/90 text-gray-800 dark:text-gray-200 font-bold text-sm hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer select-none";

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

        {/* Pola Cepat / Smart Template (#4) */}
        {smartTemplates.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Pola Cepat
              </span>
              <span className="text-[10px] text-gray-400 dark:text-gray-500">
                1 klik isi otomatis
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {smartTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="shrink-0 rounded-xl border border-gray-200/90 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-800/70 hover:border-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/20 px-2.5 py-1.5 text-left transition cursor-pointer"
                >
                  <span className="block text-[11px] font-semibold text-gray-800 dark:text-gray-100 truncate max-w-[130px]">
                    {tpl.label}
                  </span>
                  <span className="block text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                    {tpl.type === "income" ? "+" : "-"}Rp {tpl.amount.toLocaleString("id-ID")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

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

        {/* Nominal + Preset Cepat + Toggle Keypad/Kalkulator & Split/Ongkir/Diskon */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
              Nominal <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-expanded={showSplitPanel}
                aria-pressed={showSplitPanel}
                onClick={() => setShowSplitPanel((prev) => !prev)}
                className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer ${
                  showSplitPanel || splitPeople > 1
                    ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                    : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/90 text-gray-700 dark:text-gray-200 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-300"
                }`}
              >
                {splitPeople > 1 ? `Patungan 1/${splitPeople}` : "Patungan & Diskon"}
              </button>
              <button
                type="button"
                aria-expanded={showKeypad}
                aria-pressed={showKeypad}
                onClick={() => setKeypadMode(!showKeypad)}
                className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer ${
                  showKeypad
                    ? "border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                    : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/90 text-gray-700 dark:text-gray-200 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400"
                }`}
              >
                {showKeypad ? "Mode Keyboard HP" : "Keypad & Kalkulator"}
              </button>
            </div>
          </div>

          <div
            onMouseDown={(e) => {
              if (!showKeypad) return;
              e.preventDefault();
              getVisibleAmountInput()?.blur();
            }}
            onClick={() => {
              if (!showKeypad) setKeypadMode(true);
            }}
          >
            <AmountInput name="amount" required autoFocus={false} />
          </div>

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

          {showSplitPanel && (
            <div className="rounded-2xl border border-amber-200/90 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Patungan & Penyesuaian Struk
                  </p>
                  <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80 tabular-nums">
                    Bagianmu: <strong>Rp {computedPersonalShare.toLocaleString("id-ID")}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplySplitToNotes}
                  className="rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-2.5 py-1 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 transition cursor-pointer"
                >
                  + Catatan
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSplitPeople(1);
                    applySubtotalWithAdjustments(activeSubtotalForSplit, 1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    splitPeople === 1
                      ? "bg-amber-700 text-white border-amber-700"
                      : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"
                  }`}
                >
                  Sendiri
                </button>
                {SPLIT_CHOICES.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      setSplitPeople(count);
                      applySubtotalWithAdjustments(activeSubtotalForSplit, count);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border tabular-nums transition cursor-pointer ${
                      splitPeople === count
                        ? "bg-amber-700 text-white border-amber-700"
                        : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    ÷{count} Orang
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300 block mb-1">
                    Ongkir / Admin (+)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={extraFee}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      setExtraFee(digits);
                      applySubtotalWithAdjustments(
                        activeSubtotalForSplit,
                        splitPeople,
                        digits,
                        discountAmount,
                        splitShareFee
                      );
                    }}
                    placeholder="0"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/70 px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300 block mb-1">
                    Diskon / Voucher (-)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={discountAmount}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "");
                      setDiscountAmount(digits);
                      applySubtotalWithAdjustments(
                        activeSubtotalForSplit,
                        splitPeople,
                        extraFee,
                        digits,
                        splitShareFee
                      );
                    }}
                    placeholder="0"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950/70 px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {splitPeople > 1 && (
                <label className="flex items-center gap-2 text-[11px] text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={splitShareFee}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSplitShareFee(checked);
                      applySubtotalWithAdjustments(
                        activeSubtotalForSplit,
                        splitPeople,
                        extraFee,
                        discountAmount,
                        checked
                      );
                    }}
                    className="rounded border-gray-300 text-amber-700 focus:ring-amber-500"
                  />
                  <span>Bagi rata ongkir & diskon ke {splitPeople} orang</span>
                </label>
              )}
            </div>
          )}

          {showKeypad && (
            <div
              data-no-swipe="true"
              className="rounded-2xl border border-gray-200/90 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-950/70 p-2.5 space-y-2 select-none"
            >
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
                <button type="button" onClick={() => handleKeypadDigit("7")} className={numBtnClass}>
                  7
                </button>
                <button type="button" onClick={() => handleKeypadDigit("8")} className={numBtnClass}>
                  8
                </button>
                <button type="button" onClick={() => handleKeypadDigit("9")} className={numBtnClass}>
                  9
                </button>
                <button
                  type="button"
                  aria-label="Bagi"
                  onClick={() => handleKeypadOperator("÷")}
                  className={`${opBtnClass} ${
                    operator === "÷" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                  }`}
                >
                  ÷
                </button>

                <button type="button" onClick={() => handleKeypadDigit("4")} className={numBtnClass}>
                  4
                </button>
                <button type="button" onClick={() => handleKeypadDigit("5")} className={numBtnClass}>
                  5
                </button>
                <button type="button" onClick={() => handleKeypadDigit("6")} className={numBtnClass}>
                  6
                </button>
                <button
                  type="button"
                  aria-label="Kali"
                  onClick={() => handleKeypadOperator("×")}
                  className={`${opBtnClass} ${
                    operator === "×" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                  }`}
                >
                  ×
                </button>

                <button type="button" onClick={() => handleKeypadDigit("1")} className={numBtnClass}>
                  1
                </button>
                <button type="button" onClick={() => handleKeypadDigit("2")} className={numBtnClass}>
                  2
                </button>
                <button type="button" onClick={() => handleKeypadDigit("3")} className={numBtnClass}>
                  3
                </button>
                <button
                  type="button"
                  aria-label="Kurang"
                  onClick={() => handleKeypadOperator("-")}
                  className={`${opBtnClass} ${
                    operator === "-" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                  }`}
                >
                  −
                </button>

                <button type="button" onClick={() => handleKeypadDigit("0")} className={numBtnClass}>
                  0
                </button>
                <button type="button" onClick={() => handleKeypadDigit("00")} className={numBtnClass}>
                  00
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadDigit("000")}
                  className={`${numBtnClass} text-red-600 dark:text-red-400`}
                >
                  000
                </button>
                <button
                  type="button"
                  aria-label="Tambah"
                  onClick={() => handleKeypadOperator("+")}
                  className={`${opBtnClass} ${
                    operator === "+" ? "ring-2 ring-red-500 text-red-600 dark:text-red-400" : ""
                  }`}
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => applyPresetAmount(0, true)}
                  className="h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                >
                  C
                </button>
                <button
                  type="button"
                  aria-label="Hapus satu digit"
                  onClick={handleKeypadBackspace}
                  className="h-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer"
                >
                  ⌫
                </button>
                <button
                  type="button"
                  disabled={!operator}
                  onClick={handleKeypadEquals}
                  className="col-span-2 h-10 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 disabled:opacity-40 text-xs font-bold tracking-tight hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  {operator ? "= Hitung Hasil" : "Kalkulator (+ − × ÷)"}
                </button>
              </div>
            </div>
          )}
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
            value={locationValue}
            onChange={(e) => setLocationValue(e.target.value)}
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