import Link from "next/link";

type GenericRecord = Record<string, unknown>;

type Props = {
  goals: GenericRecord[];
  debts: GenericRecord[];
};

function formatRupiah(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + "Rp " + Math.abs(n).toLocaleString("id-ID");
}

function pickNumber(obj: GenericRecord, keys: string[], fallback = 0): number {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "number" && !Number.isNaN(val)) return val;
    if (typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return fallback;
}

function pickString(obj: GenericRecord, keys: string[], fallback: string): string {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "string" && val.trim() !== "") return val.trim();
  }
  return fallback;
}

function milestoneLabel(pct: number): string {
  if (pct >= 100) return "Selesai";
  if (pct >= 75) return "Hampir tuntas";
  if (pct >= 50) return "Setengah jalan";
  if (pct >= 25) return "Awal bagus";
  return "Mulai jalan";
}

export default function GoalsDebtsPulse({ goals, debts }: Props) {
  if (goals.length === 0 && debts.length === 0) return null;

  const topGoals = goals.slice(0, 2).map((g, idx) => {
    const name = pickString(g, ["title", "name", "label"], `Target #${idx + 1}`);
    const current = pickNumber(g, ["current", "currentAmount", "saved", "amount"], 0);
    const target = Math.max(
      pickNumber(g, ["target", "targetAmount", "goalAmount"], 1),
      1
    );
    const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
    return { id: String(g.id ?? idx), name, current, target, pct };
  });

  const topDebts = debts.slice(0, 2).map((d, idx) => {
    const name = pickString(d, ["title", "name", "person", "creditor"], `Hutang #${idx + 1}`);
    const total = Math.max(
      pickNumber(d, ["total", "totalAmount", "initialAmount", "amount"], 1),
      1
    );
    const remaining = Math.max(
      pickNumber(d, ["remaining", "remainingAmount", "left"], total),
      0
    );
    const paid = Math.max(total - remaining, 0);
    const pct = Math.min(100, Math.max(0, Math.round((paid / total) * 100)));
    return { id: String(d.id ?? idx), name, remaining, total, pct };
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {topGoals.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Progres Goals
            </h3>
            <Link
              href="/goals"
              className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Kelola →
            </Link>
          </div>

          <div className="space-y-3">
            {topGoals.map((g) => (
              <div key={g.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold truncate">{g.name}</span>
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                    {g.pct}% · {milestoneLabel(g.pct)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${g.pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                  {formatRupiah(g.current)} / {formatRupiah(g.target)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {topDebts.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Pelunasan Hutang
            </h3>
            <Link
              href="/hutang"
              className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Kelola →
            </Link>
          </div>

          <div className="space-y-3">
            {topDebts.map((d) => (
              <div key={d.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold truncate">{d.name}</span>
                  <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0">
                    {d.pct}% terlunasi
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${d.pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                  Sisa {formatRupiah(d.remaining)} dari {formatRupiah(d.total)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}