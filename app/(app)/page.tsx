import {
  getTransactions,
  deleteTransaction,
  processRecurring,
  getBudgets,
  updateTransaction,
  getInsightSettings,
  getGoals,
  getDebts,
  getCategories,
  getWallets,
} from "@/lib/storage";
import { INSIGHT_TEMPLATES, type MoodType } from "@/lib/insight-config";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import ChartKlien from "@/components/ChartKlien";
import BudgetProgress from "@/components/BudgetProgress";
import BudgetAlert from "@/components/BudgetAlert";
import BalanceDisplay from "@/components/BalanceDisplay";
import ShareDashboardButton from "@/components/ShareDashboardButton";
import DailyInsightWidget from "@/components/DailyInsightWidget";
import DailySparkline, { type DailyCashflowPoint } from "@/components/DailySparkline";
import BocorHalusRadar from "@/components/BocorHalusRadar";
import GoalsDebtsPulse from "@/components/GoalsDebtsPulse";
import RecurringSyncBanner from "@/components/RecurringSyncBanner";
import QuickTransactionFAB from "@/components/QuickTransactionFAB";
import RecentTransactionsFeed from "@/components/RecentTransactionsFeed";

function categoryIcon(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("makan") || c.includes("food") || c.includes("kopi")) return "🍔";
  if (c.includes("transport") || c.includes("bensin") || c.includes("ojek")) return "🚗";
  if (c.includes("belanja") || c.includes("shop")) return "🛍️";
  if (c.includes("gaji") || c.includes("salary") || c.includes("bonus")) return "💼";
  if (c.includes("listrik") || c.includes("air") || c.includes("internet") || c.includes("tagihan")) return "💡";
  if (c.includes("kesehatan") || c.includes("obat") || c.includes("dokter")) return "💊";
  if (c.includes("hiburan") || c.includes("nonton") || c.includes("game")) return "🎮";
  if (c.includes("pendidikan") || c.includes("buku") || c.includes("kursus")) return "📚";
  if (c.includes("rumah") || c.includes("sewa")) return "🏠";
  return "💵";
}

function formatRupiah(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + "Rp " + Math.abs(n).toLocaleString("id-ID");
}

function slugifyCategory(name: string): string {
  return encodeURIComponent(name.toLowerCase().trim().replace(/\s+/g, "-"));
}

function resolveDailyMood(params: {
  todayIncome: number;
  todayExpense: number;
  avgDailyExpense: number;
}): MoodType {
  const { todayIncome, todayExpense, avgDailyExpense } = params;

  if (todayIncome === 0 && todayExpense === 0) return "neutral";
  if (todayIncome > 0 && todayExpense === 0 && todayIncome >= 250000) return "excellent";
  if (todayIncome > todayExpense && todayExpense <= Math.max(avgDailyExpense, 50000)) return "happy";
  if (todayIncome > 0 && todayIncome === todayExpense) return "impas";
  if (todayExpense > todayIncome && todayIncome > 0) return "defisit";
  if (avgDailyExpense > 0 && todayExpense > avgDailyExpense * 1.25) return "boros";
  if (todayExpense > 0 && todayIncome === 0 && todayExpense >= 150000) return "boros";

  return "neutral";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const params = await searchParams;
  const processedCount = await processRecurring(userId);

  const [all, budgets, insightSettings, goals, debts, categories, wallets] =
    await Promise.all([
      getTransactions(userId),
      getBudgets(userId),
      getInsightSettings(userId).catch(() => null),
      getGoals(userId).catch(() => []),
      getDebts(userId).catch(() => []),
      getCategories(userId).catch(() => []),
      getWallets(userId).catch(() => []),
    ]);

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const activeMonth = params.month || defaultMonth;

  const prevMonthDate = new Date(activeMonth + "-01");
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonthStr = prevMonthDate.toISOString().slice(0, 7);

  const nextMonthDate = new Date(activeMonth + "-01");
  nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);
  const nextMonthStr = nextMonthDate.toISOString().slice(0, 7);

  const monthTransactions = all.filter((t) => t.date.startsWith(activeMonth));
  const prevMonthTransactions = all.filter((t) => t.date.startsWith(prevMonthStr));
  const todayTransactions = all.filter((t) => t.date.startsWith(todayStr));

  const todayIncome = todayTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const todayExpense = todayTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const todayNet = todayIncome - todayExpense;

  const totalIncome = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const prevTotalExpense = prevMonthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const expenseDeltaPct =
    prevTotalExpense > 0
      ? Math.round(((totalExpense - prevTotalExpense) / prevTotalExpense) * 100)
      : null;

  const balance = totalIncome - totalExpense;

  const expenseByCategory = Object.entries(
    monthTransactions
      .filter((t) => t.type === "expense")
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const topCategory = expenseByCategory[0] ?? null;
  const topCategoryPct =
    topCategory && totalExpense > 0
      ? Math.round((topCategory.value / totalExpense) * 100)
      : 0;

  const budgetStatuses = budgets.map((b) => {
    const spent = monthTransactions
      .filter((t) => t.type === "expense" && t.category === b.category)
      .reduce((sum, t) => sum + t.amount, 0);
    const percentage = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
    const status: "safe" | "warning" | "over" =
      percentage >= 100 ? "over" : percentage >= 80 ? "warning" : "safe";
    return { category: b.category, limit: b.limit, spent, percentage, status };
  });

  const recentTransactions = [...all]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);

  const daysInMonth = new Date(
    Number(activeMonth.slice(0, 4)),
    Number(activeMonth.slice(5, 7)),
    0
  ).getDate();
  const avgDailyExpense = totalExpense / daysInMonth;

  const isCurrentMonth = activeMonth === defaultMonth;
  const elapsedDays = isCurrentMonth ? Math.max(now.getDate(), 1) : daysInMonth;
  const remainingDays = isCurrentMonth
    ? Math.max(daysInMonth - now.getDate() + 1, 1)
    : daysInMonth;
  const safeDailyAllowance = balance > 0 ? Math.round(balance / remainingDays) : 0;
  const currentDailyPace = Math.round(totalExpense / elapsedDays);
  const projectedMonthExpense = currentDailyPace * daysInMonth;
  const savingsRate =
    totalIncome > 0 && balance > 0 ? Math.round((balance / totalIncome) * 100) : 0;

  const dailyCashflow: DailyCashflowPoint[] = Array.from(
    { length: daysInMonth },
    (_, idx) => {
      const day = idx + 1;
      const dateStr = `${activeMonth}-${String(day).padStart(2, "0")}`;
      const dayTx = monthTransactions.filter((t) => t.date.startsWith(dateStr));
      const income = dayTx
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = dayTx
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        day,
        date: dateStr,
        income,
        expense,
        net: income - expense,
      };
    }
  );

  const mood = resolveDailyMood({
    todayIncome,
    todayExpense,
    avgDailyExpense,
  });

  const customMood = insightSettings?.[mood];
  const insightTitle = customMood?.title?.trim() || INSIGHT_TEMPLATES[mood].title;
  const insightMessage = customMood?.message?.trim() || INSIGHT_TEMPLATES[mood].message;

  async function handleDelete(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    await deleteTransaction(session.user.id, formData.get("id") as string);
    revalidatePath("/");
  }

  async function handleUpdate(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");
    const id = formData.get("id") as string;
    const amount = Number(formData.get("amount"));
    const type = formData.get("type") as "income" | "expense";
    const category = (formData.get("category") as string).trim();
    const wallet = (formData.get("wallet") as string)?.trim() || "Tunai";
    const date = formData.get("date") as string;

    if (!id || !amount || !category) throw new Error("Data tidak lengkap");

    await updateTransaction(session.user.id, id, {
      date,
      amount,
      type,
      category,
      wallet,
      notes: ((formData.get("notes") as string) || "").trim(),
    });
    revalidatePath("/");
  }

  const monthLabel = new Date(activeMonth + "-01").toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  return (
    <main className="px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-4xl mx-auto lg:mx-0 pb-28">
      <RecurringSyncBanner processedCount={processedCount} />

      {budgetStatuses.length > 0 && <BudgetAlert items={budgetStatuses} />}

      {/* WIDGET INSIGHT HARIAN */}
      <DailyInsightWidget
        mood={mood}
        title={insightTitle}
        message={insightMessage}
        todayNet={todayNet}
      />

      {/* HERO SALDO */}
      <section
        aria-label="Ringkasan saldo bulanan"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-red-600 to-rose-800 p-5 sm:p-7 text-white shadow-[0_14px_34px_-12px_rgba(220,38,38,0.45)] ring-1 ring-white/15"
      >
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
        <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />

        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-black/15 px-2.5 py-1 ring-1 ring-white/15">
              <Link
                href={`/?month=${prevMonthStr}`}
                aria-label="Bulan sebelumnya"
                className="p-1 rounded-full hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition text-white/80 hover:text-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </Link>
              <span className="px-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-white/95">
                {monthLabel}
              </span>
              <Link
                href={`/?month=${nextMonthStr}`}
                aria-label="Bulan berikutnya"
                className="p-1 rounded-full hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition text-white/80 hover:text-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Link>
            </div>

            <ShareDashboardButton
              balance={balance}
              income={totalIncome}
              expense={totalExpense}
              monthLabel={monthLabel}
            />
          </div>

          <BalanceDisplay
            balance={balance}
            income={totalIncome}
            expense={totalExpense}
          />

          <div className="pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-white/85 font-medium">
              {isCurrentMonth
                ? `Ritme aman · ${remainingDays} hari tersisa`
                : `Estimasi harian · ${daysInMonth} hari`}
            </span>
            <span className="font-semibold tabular-nums bg-black/25 px-3 py-1 rounded-full ring-1 ring-white/15">
              {balance > 0
                ? `~${formatRupiah(safeDailyAllowance)} / hari`
                : isCurrentMonth && totalExpense > 0
                ? `Proyeksi keluar: ~${formatRupiah(projectedMonthExpense)}`
                : "Saldo belum positif"}
            </span>
          </div>
        </div>
      </section>

      {/* METRIK CEPAT + PERBANDINGAN BULAN LALU */}
      <section aria-label="Metrik utama bulan ini" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex sm:flex-col items-center sm:items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Rata-rata / hari
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-base font-bold tracking-tight tabular-nums text-gray-900 dark:text-gray-100">
              {formatRupiah(Math.round(avgDailyExpense))}
            </p>
            {expenseDeltaPct !== null && (
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  expenseDeltaPct <= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {expenseDeltaPct > 0 ? `+${expenseDeltaPct}%` : `${expenseDeltaPct}%`}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex sm:flex-col items-center sm:items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Transaksi
          </p>
          <p className="text-base font-bold tracking-tight tabular-nums text-gray-900 dark:text-gray-100">
            {monthTransactions.length}x
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex sm:flex-col items-center sm:items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Rasio hemat
          </p>
          <p
            className={`text-base font-bold tracking-tight tabular-nums ${
              savingsRate >= 20
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {savingsRate}%
          </p>
        </div>
      </section>

      {budgetStatuses.length > 0 && <BudgetProgress items={budgetStatuses} />}

      {expenseByCategory.length > 0 && (
        <section
          aria-label="Rincian pengeluaran"
          className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800/90 p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-4 bg-red-600 rounded-full" />
              <h2 className="font-semibold text-sm tracking-tight">Pengeluaran</h2>
            </div>
            <Link
              href="/statistik"
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
            >
              Lihat detail →
            </Link>
          </div>

          {topCategory && (
            <Link
              href={`/statistik/kategori/${slugifyCategory(topCategory.name)}`}
              className="group flex items-center justify-between gap-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/70 px-3.5 py-2.5 text-xs hover:border-red-500/60 hover:bg-red-50/50 dark:hover:bg-red-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm">{categoryIcon(topCategory.name)}</span>
                <span className="truncate text-gray-700 dark:text-gray-200">
                  Terbesar: <strong className="font-semibold">{topCategory.name}</strong>{" "}
                  <span className="tabular-nums text-gray-500 dark:text-gray-400">
                    ({topCategoryPct}%)
                  </span>
                </span>
              </div>
              <span className="font-semibold tabular-nums text-red-600 dark:text-red-400 shrink-0 group-hover:translate-x-0.5 transition-transform">
                {formatRupiah(topCategory.value)} →
              </span>
            </Link>
          )}

          <ChartKlien data={expenseByCategory} type="expense" />
        </section>
      )}

      {monthTransactions.length > 0 && (
        <DailySparkline points={dailyCashflow} monthLabel={monthLabel} />
      )}

      {/* BOCOR HALUS RADAR */}
      <BocorHalusRadar transactions={all} />

      <GoalsDebtsPulse
        goals={goals as Record<string, unknown>[]}
        debts={debts as Record<string, unknown>[]}
      />

      <section aria-label="Transaksi terbaru" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-4 bg-red-600 rounded-full" />
            <h2 className="font-semibold text-sm tracking-tight">Transaksi Terbaru</h2>
          </div>
          <Link
            href="/transaksi"
            className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
          >
            Lihat semua →
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white/60 dark:bg-gray-900/50 py-12 px-4 text-center space-y-2">
            <p className="text-3xl" aria-hidden="true">📝</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Belum ada transaksi tercatat
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Catat pemasukan atau pengeluaran pertamamu untuk mulai memantau arus kas.
            </p>
            <div className="pt-2">
              <Link
                href="/transaksi"
                className="inline-flex items-center justify-center text-xs bg-red-600 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 text-white font-semibold px-4 py-2.5 rounded-xl transition"
              >
                + Tambah Transaksi
              </Link>
            </div>
          </div>
        ) : (
          <RecentTransactionsFeed
            transactions={recentTransactions}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        )}
      </section>

      {/* TOMBOL CATAT KILAT (CTRL+K) */}
      <QuickTransactionFAB categories={categories} wallets={wallets} />
    </main>
  );
}