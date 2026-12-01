"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";

type TopCategory = {
  name: string;
  value: number;
  percentage: number;
};

type Props = {
  type: "dashboard" | "statistik";
  data: {
    balance?: number;
    income?: number;
    expense?: number;
    monthLabel?: string;
    topCategories?: TopCategory[];
  };
  onClose: () => void;
};

function formatRupiah(n: number): string {
  const sign = n < 0 ? "-" : "";
  return sign + "Rp " + Math.abs(n).toLocaleString("id-ID");
}

export default function ShareCard({ type, data, onClose }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const monthLabel = data.monthLabel || "Bulan Ini";
  const balance = data.balance ?? 0;
  const income = data.income ?? 0;
  const expense = data.expense ?? 0;

  const buildReceiptText = () => {
    const lines = [
      "=== MY MONEY · STRUK RINGKASAN ===",
      `Periode : ${monthLabel}`,
      "----------------------------------",
    ];

    if (type === "dashboard") {
      lines.push(`Saldo       : ${formatRupiah(balance)}`);
      lines.push(`Pemasukan   : ${formatRupiah(income)}`);
      lines.push(`Pengeluaran : ${formatRupiah(expense)}`);
    } else {
      lines.push(`Total Keluar: ${formatRupiah(expense)}`);
      if (data.topCategories && data.topCategories.length > 0) {
        lines.push("Top Kategori:");
        data.topCategories.slice(0, 3).forEach((c, idx) => {
          lines.push(
            `${idx + 1}. ${c.name} (${c.percentage}%) - ${formatRupiah(c.value)}`
          );
        });
      }
    }

    lines.push("----------------------------------");
    lines.push("Dicatat lewat My Money");
    return lines.join("\n");
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(buildReceiptText());
      setCopied(true);
      toast.success("Ringkasan struk berhasil disalin!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin teks ke clipboard");
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setIsDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `mymoney-struk-${type}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Struk PNG berhasil di-download!");
    } catch {
      toast.error("Gagal membuat gambar struk");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex flex-col items-center gap-4 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        {/* AREA STRUK YANG BISA DI-EXPORT PNG */}
        <div
          ref={cardRef}
          className="w-full bg-zinc-950 text-zinc-100 rounded-2xl border border-zinc-800 p-5 shadow-2xl font-mono"
        >
          {/* Header Struk */}
          <div className="text-center pb-3 border-b border-dashed border-zinc-700">
            <div className="inline-flex items-center gap-2">
              <span className="w-6 h-6 rounded bg-red-600 text-white font-sans font-bold text-xs flex items-center justify-center">
                Rp
              </span>
              <span className="font-sans font-bold tracking-wider uppercase text-sm">
                My Money
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              STRUK RINGKASAN · {monthLabel.toUpperCase()}
            </p>
          </div>

          {/* Isi Struk */}
          {type === "dashboard" ? (
            <div className="py-4 space-y-2.5 text-xs border-b border-dashed border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">SALDO BERSIH</span>
                <span className="font-sans font-bold text-base tabular-nums text-white">
                  {formatRupiah(balance)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">PEMASUKAN</span>
                <span className="tabular-nums text-emerald-400 font-medium">
                  +{formatRupiah(income)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">PENGELUARAN</span>
                <span className="tabular-nums text-red-400 font-medium">
                  -{formatRupiah(expense)}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-4 space-y-3 text-xs border-b border-dashed border-zinc-700">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">TOTAL KELUAR</span>
                <span className="font-sans font-bold text-base tabular-nums text-red-400">
                  {formatRupiah(expense)}
                </span>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                <p className="text-[10px] text-zinc-500 uppercase">
                  Top Kategori
                </p>
                {data.topCategories?.slice(0, 3).map((c, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="truncate pr-2">
                      {i + 1}. {c.name} ({c.percentage}%)
                    </span>
                    <span className="tabular-nums text-zinc-200">
                      {formatRupiah(c.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Struk */}
          <div className="pt-3 text-center space-y-1">
            <p className="text-[10px] text-zinc-500">
              Simpan atau salin ringkasan catatanmu
            </p>
            <p className="text-[10px] tracking-widest text-zinc-600">
              * * * TERIMA KASIH * * *
            </p>
          </div>
        </div>

        {/* TOMBOL AKSI: SALIN, DOWNLOAD PNG, TUTUP */}
        <div className="flex flex-wrap items-center justify-center gap-2 w-full">
          <button
            type="button"
            onClick={handleCopyText}
            className="flex-1 min-w-[120px] px-4 py-2.5 rounded-xl bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition cursor-pointer"
          >
            {copied ? "✓ Tersalin" : "Salin Struk"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex-1 min-w-[130px] px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-50 cursor-pointer"
          >
            {isDownloading ? "Menyimpan..." : "Download PNG"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-xs font-medium hover:bg-white/20 transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}