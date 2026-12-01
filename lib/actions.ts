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

  const created = await addTransaction(session.user.id, checked.data);
  revalidatePath("/");
  revalidatePath("/transaksi");
  revalidatePath("/statistik");

  return { success: true, data: created };
}