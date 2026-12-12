"use server";

import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import {
  addTransaction,
  saveInsightSettings,
  InsightSettingsType,
} from "@/lib/storage";
import { INSIGHT_TEMPLATES } from "@/lib/insight-config";
import {
  sanitizeInsightSettings,
  validateTransactionInput,
} from "@/lib/validation";

function getCurrentLocalTimeHHmm(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

export async function saveInsightSettingsAction(
  settings: Partial<InsightSettingsType>
) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const sanitized = sanitizeInsightSettings(settings, INSIGHT_TEMPLATES);
  await saveInsightSettings(session.user.id, sanitized);

  revalidatePath("/");
  revalidatePath("/pengaturan");

  return { success: true, data: sanitized };
}

export async function createValidatedTransactionAction(raw: {
  date: string;
  time?: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  wallet?: string;
  notes?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const checked = validateTransactionInput(raw);
  if (!checked.ok) {
    throw new Error(checked.error);
  }

  const localTime =
    raw.time && /^\d{2}:\d{2}(:\d{2})?$/.test(raw.time)
      ? raw.time.slice(0, 5)
      : getCurrentLocalTimeHHmm();

  const payload = {
    ...checked.data,
    time: localTime,
  };

  const created = await addTransaction(
    session.user.id,
    payload as Parameters<typeof addTransaction>[1]
  );

  revalidatePath("/");
  revalidatePath("/transaksi");
  revalidatePath("/statistik");

  return { success: true, data: created };
}