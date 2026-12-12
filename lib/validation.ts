import type { MoodType } from "@/lib/insight-config";

export type ValidatedTransactionInput = {
  date: string;
  time?: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  wallet: string;
  notes: string;
};

function getCurrentLocalTimeHHmm(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

export function validateTransactionInput(raw: {
  date?: unknown;
  time?: unknown;
  amount?: unknown;
  type?: unknown;
  category?: unknown;
  wallet?: unknown;
  notes?: unknown;
}):
  | { ok: true; data: ValidatedTransactionInput }
  | { ok: false; error: string } {
  const amount = Number(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000_000) {
    return {
      ok: false,
      error: "Nominal transaksi harus lebih dari 0 dan wajar.",
    };
  }

  const type =
    raw.type === "income" || raw.type === "expense" ? raw.type : null;
  if (!type) {
    return { ok: false, error: "Tipe transaksi tidak valid." };
  }

  const category =
    typeof raw.category === "string" ? raw.category.trim() : "";
  if (!category || category.length > 60) {
    return {
      ok: false,
      error: "Kategori wajib diisi (maksimal 60 karakter).",
    };
  }

  const date = typeof raw.date === "string" ? raw.date.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) {
    return { ok: false, error: "Format tanggal tidak valid." };
  }

  const rawTime = typeof raw.time === "string" ? raw.time.trim() : "";
  const time = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(rawTime)
    ? rawTime.slice(0, 5)
    : getCurrentLocalTimeHHmm();

  const wallet =
    typeof raw.wallet === "string" && raw.wallet.trim()
      ? raw.wallet.trim().slice(0, 40)
      : "Tunai";

  const notes =
    typeof raw.notes === "string" ? raw.notes.trim().slice(0, 200) : "";

  return {
    ok: true,
    data: { date, time, amount, type, category, wallet, notes },
  };
}

export function sanitizeInsightText(
  value: unknown,
  maxLength: number,
  fallback: string
): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeInsightSettings(
  input: Partial<Record<MoodType, { title?: unknown; message?: unknown }>>,
  defaults: Record<MoodType, { title: string; message: string }>
): Record<MoodType, { title: string; message: string }> {
  const moods: MoodType[] = [
    "excellent",
    "happy",
    "neutral",
    "impas",
    "boros",
    "defisit",
  ];

  const result = {} as Record<MoodType, { title: string; message: string }>;
  for (const mood of moods) {
    const item = input?.[mood];
    result[mood] = {
      title: sanitizeInsightText(item?.title, 50, defaults[mood].title),
      message: sanitizeInsightText(item?.message, 160, defaults[mood].message),
    };
  }
  return result;
}