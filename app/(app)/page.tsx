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
    <main className="px-4 sm:px-6 lg:px-8 py-6 space-y-5 max-w-5xl mx-auto lg:mx-0 pb-28">
      <RecurringSyncBanner processedCount={processedCount} />
      {budgetStatuses.length > 0 && <BudgetAlert items={budgetStatuses} />}

      {/* TOP INSIGHT BANNER */}
      <DailyInsightWidget
        mood={mood}
        title={insightTitle}
        message={insightMessage}
        todayNet={todayNet}
      />

      {/* BENTO UTAMA: HERO SALDO + 3 KARTU METRIK BERKARAKTER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section
          aria-label="Ringkasan saldo bulanan"
          className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-red-600 to-rose-900 p-5 sm:p-7 text-white shadow-[0_18px_40px_-14px_rgba(220,38,38,0.5)] ring-1 ring-white/15 flex flex-col justify-between"
        >
          <div className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full bg-amber-300/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-rose-950/50 blur-2xl" />

          <div className="relative space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-1 ring-1 ring-white/15 backdrop-blur-xs">
                <Link
                  href={`/?month=${prevMonthStr}`}
                  aria-label="Bulan sebelumnya"
                  className="p-1 rounded-full hover:bg-white/20 transition text-white/85 hover:text-white"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </Link>
                <span className="px-1.5 text-[11px] uppercase tracking-[0.16em] font-bold text-white">
                  {monthLabel}
                </span>
                <Link
                  href={`/?month=${nextMonthStr}`}
                  aria-label="Bulan berikutnya"
                  className="p-1 rounded-full hover:bg-white/20 transition text-white/85 hover:text-white"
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
          </div>

          <div className="relative pt-4 mt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-white/90 font-medium">
              {isCurrentMonth
                ? `Ritme aman · ${remainingDays} hari tersisa`
                : `Estimasi harian · ${daysInMonth} hari`}
            </span>
            <span className="font-bold tabular-nums bg-black/30 px-3 py-1 rounded-full ring-1 ring-white/15 text-amber-200">
              {balance > 0
                ? `~${formatRupiah(safeDailyAllowance)} / hari`
                : isCurrentMonth && totalExpense > 0
                ? `Proyeksi keluar: ~${formatRupiah(projectedMonthExpense)}`
                : "Saldo belum positif"}
            </span>
          </div>
        </section>

        {/* BENTO KANAN: 3 BLOK METRIK TAJAM */}
        <section
          aria-label="Metrik utama bulan ini"
          className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3"
        >
          <div className="rounded-2xl bg-zinc-950 text-white border border-zinc-800 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                Rata-rata / Hari
              </p>
              <p className="text-lg font-extrabold tracking-tight tabular-nums mt-1">
                {formatRupiah(Math.round(avgDailyExpense))}
              </p>
            </div>
            {expenseDeltaPct !== null && (
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
                  expenseDeltaPct <= 0
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                }`}
              >
                {expenseDeltaPct > 0 ? `+${expenseDeltaPct}%` : `${expenseDeltaPct}%`}
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border-l-4 border-l-red-600 border border-zinc-200/90 dark:border-zinc-800 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                Frekuensi Catat
              </p>
              <p className="text-lg font-extrabold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-100 mt-1">
                {monthTransactions.length} Transaksi
              </p>
            </div>
            <Link
              href="/transaksi"
              className="rounded-xl bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-red-600 hover:text-white transition"
            >
              + Catat
            </Link>
          </div>

          <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/25 border border-amber-300/80 dark:border-amber-800/70 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
                Rasio Hemat
              </p>
              <p
                className={`text-xl font-black tracking-tight tabular-nums mt-0.5 ${
                  savingsRate >= 20
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400"
                }`}
              >
                {savingsRate}%
              </p>
            </div>
            <span className="text-[11px] font-semibold text-amber-900/75 dark:text-amber-200/75 text-right">
              {savingsRate >= 20 ? "Sehat & Terjaga" : "Perlu Dijaga"}
            </span>
          </div>
        </section>
      </div>

      {budgetStatuses.length > 0 && <BudgetProgress items={budgetStatuses} />}

      {/* BENTO ANALITIK: PENGELUARAN KATEGORI + RADAR BOCOR HALUS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {expenseByCategory.length > 0 && (
          <section
            aria-label="Rincian pengeluaran"
            className="lg:col-span-7 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-5 bg-red-600 rounded-full" />
                <h2 className="font-bold text-sm sm:text-base tracking-tight">
                  Pengeluaran per Kategori
                </h2>
              </div>
              <Link
                href="/statistik"
                className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
              >
                Statistik →
              </Link>
            </div>

            {topCategory && (
              <Link
                href={`/statistik/kategori/${slugifyCategory(topCategory.name)}`}
                className="group flex items-center justify-between gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 text-xs hover:border-red-500 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-base">{categoryIcon(topCategory.name)}</span>
                  <span className="truncate text-zinc-700 dark:text-zinc-200">
                    Puncak: <strong className="font-bold">{topCategory.name}</strong>{" "}
                    <span className="tabular-nums text-zinc-500">({topCategoryPct}%)</span>
                  </span>
                </div>
                <span className="font-bold tabular-nums text-red-600 dark:text-red-400 shrink-0">
                  {formatRupiah(topCategory.value)} →
                </span>
              </Link>
            )}

            <ChartKlien data={expenseByCategory} type="expense" />
          </section>
        )}

        <div className={expenseByCategory.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
          <BocorHalusRadar transactions={all} />
        </div>
      </div>

      {monthTransactions.length > 0 && (
        <DailySparkline points={dailyCashflow} monthLabel={monthLabel} />
      )}

      <GoalsDebtsPulse
        goals={goals as Record<string, unknown>[]}
        debts={debts as Record<string, unknown>[]}
      />

      <section aria-label="Transaksi terbaru" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-5 bg-red-600 rounded-full" />
            <h2 className="font-bold text-sm sm:text-base tracking-tight">
              Transaksi Terbaru
            </h2>
          </div>
          <Link
            href="/transaksi"
            className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
          >
            Lihat semua →
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 py-12 px-4 text-center space-y-2">
            <p className="text-3xl" aria-hidden="true">📝</p>
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              Belum ada transaksi tercatat
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Catat pemasukan atau pengeluaran pertamamu untuk mulai memantau arus kas.
            </p>
            <div className="pt-2">
              <Link
                href="/transaksi"
                className="inline-flex items-center justify-center text-xs bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2.5 rounded-xl transition"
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

      <QuickTransactionFAB categories={categories} wallets={wallets} />
    </main>
  );
}