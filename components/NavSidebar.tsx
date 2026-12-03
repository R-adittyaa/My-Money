"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", desc: "Ringkasan saldo & arus kas", icon: "home" },
  { href: "/transaksi", label: "Transaksi", desc: "Riwayat & filter catatan", icon: "receipt" },
  { href: "/dompet", label: "Dompet", desc: "Saldo per akun & kas", icon: "wallet" },
  { href: "/hutang", label: "Hutang", desc: "Pinjaman & tagihan aktif", icon: "file" },
  { href: "/budget", label: "Budget", desc: "Batas belanja per kategori", icon: "pie" },
  { href: "/goals", label: "Target", desc: "Progres tabungan impian", icon: "target" },
  { href: "/berulang", label: "Berulang", desc: "Jadwal transaksi otomatis", icon: "repeat" },
  { href: "/statistik", label: "Statistik", desc: "Grafik & pola pengeluaran", icon: "chart" },
  { href: "/pengaturan", label: "Pengaturan", desc: "Kategori, insight & akun", icon: "settings" },
];

function Icon({
  name,
  className = "w-4 h-4",
}: {
  name: string;
  className?: string;
}) {
  const paths: Record<string, React.ReactNode> = {
    home: (
      <>
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </>
    ),
    receipt: (
      <>
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
        <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      </>
    ),
    wallet: (
      <>
        <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
        <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
      </>
    ),
    file: (
      <>
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" x2="8" y1="13" y2="13" />
        <line x1="16" x2="8" y1="17" y2="17" />
        <line x1="10" x2="8" y1="9" y2="9" />
      </>
    ),
    pie: (
      <>
        <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
        <path d="M22 12A10 10 0 0 0 12 2v10z" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </>
    ),
    repeat: (
      <>
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      </>
    ),
    chart: (
      <>
        <line x1="12" x2="12" y1="20" y2="10" />
        <line x1="18" x2="18" y1="20" y2="4" />
        <line x1="6" x2="6" y1="20" y2="16" />
      </>
    ),
    settings: (
      <>
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

export default function NavSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [swipeHint, setSwipeHint] = useState<string | null>(null);

  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);
  const wheelAccum = useRef(0);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelLocked = useRef(false);

  const currentIndex = NAV_ITEMS.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );

  function goToIndex(targetIndex: number) {
    if (targetIndex < 0 || targetIndex >= NAV_ITEMS.length) return;
    router.push(NAV_ITEMS[targetIndex].href);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLElement>) {
    didSwipe.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;

    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx > 0 && currentIndex >= 0 && currentIndex < NAV_ITEMS.length - 1) {
        setSwipeHint(`→ ${NAV_ITEMS[currentIndex + 1].label}`);
      } else if (dx < 0 && currentIndex > 0) {
        setSwipeHint(`← ${NAV_ITEMS[currentIndex - 1].label}`);
      } else {
        setSwipeHint(null);
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLElement>) {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    dragStart.current = null;
    setSwipeHint(null);

    if (Math.abs(dx) >= 52 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx > 0 && currentIndex >= 0 && currentIndex < NAV_ITEMS.length - 1) {
        didSwipe.current = true;
        goToIndex(currentIndex + 1);
      } else if (dx < 0 && currentIndex > 0) {
        didSwipe.current = true;
        goToIndex(currentIndex - 1);
      }
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLElement>) {
    if (wheelLocked.current || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    wheelAccum.current += e.deltaX;
    if (wheelTimer.current) clearTimeout(wheelTimer.current);
    wheelTimer.current = setTimeout(() => {
      wheelAccum.current = 0;
    }, 180);

    if (wheelAccum.current > 110 && currentIndex >= 0 && currentIndex < NAV_ITEMS.length - 1) {
      wheelAccum.current = 0;
      wheelLocked.current = true;
      goToIndex(currentIndex + 1);
      setTimeout(() => {
        wheelLocked.current = false;
      }, 380);
    } else if (wheelAccum.current < -110 && currentIndex > 0) {
      wheelAccum.current = 0;
      wheelLocked.current = true;
      goToIndex(currentIndex - 1);
      setTimeout(() => {
        wheelLocked.current = false;
      }, 380);
    }
  }

  const activeItem =
    hoveredIdx !== null
      ? NAV_ITEMS[hoveredIdx]
      : currentIndex >= 0
      ? NAV_ITEMS[currentIndex]
      : NAV_ITEMS[0];

  return (
    <aside
      aria-label="Navigasi utama"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStart.current = null;
        setSwipeHint(null);
      }}
      onWheel={handleWheel}
      className="hidden lg:flex lg:flex-col w-60 shrink-0 border-r border-gray-200/90 dark:border-gray-800/90 bg-white dark:bg-gray-900 h-[calc(100vh-3.5rem)] sticky top-14 select-none"
    >
      {/* Header index ledger */}
      <div className="px-4 pt-3.5 pb-2.5 border-b border-gray-100 dark:border-gray-800/80 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">
          Ledger Index
        </span>
        <span className="text-[11px] font-semibold tabular-nums text-red-600 dark:text-red-400">
          {String((currentIndex >= 0 ? currentIndex : 0) + 1).padStart(2, "0")} /{" "}
          {String(NAV_ITEMS.length).padStart(2, "0")}
        </span>
      </div>

      {swipeHint && (
        <div
          aria-live="polite"
          className="mx-3 mt-2 rounded-lg bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-2.5 py-1 text-[11px] font-semibold text-center"
        >
          {swipeHint}
        </div>
      )}

      {/* Daftar item bergaya indexed column */}
      <nav
        onMouseLeave={() => setHoveredIdx(null)}
        className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800/70"
      >
        {NAV_ITEMS.map((item, idx) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const indexLabel = String(idx + 1).padStart(2, "0");

          return (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={(e) => {
                if (didSwipe.current) {
                  e.preventDefault();
                  didSwipe.current = false;
                }
              }}
              className={`group relative flex items-center justify-between px-4 py-3 text-sm transition-colors ${
                isActive
                  ? "bg-red-50/80 dark:bg-red-950/25 text-red-700 dark:text-red-400 font-semibold"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/60"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebarActiveRail"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-red-600 dark:bg-red-500"
                />
              )}

              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  name={item.icon}
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? "text-red-600 dark:text-red-400"
                      : "text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>

              <span
                className={`text-[11px] font-mono tabular-nums transition-colors ${
                  isActive
                    ? "text-red-600 dark:text-red-400 font-bold"
                    : "text-gray-400 dark:text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300"
                }`}
              >
                {indexLabel}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Preview deskripsi singkat saat hover (terinspirasi hover-preview di video) */}
      <div className="p-3.5 border-t border-gray-200/80 dark:border-gray-800/80 bg-gray-50/70 dark:bg-gray-950/40">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeItem.href}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className="space-y-0.5"
          >
            <p className="text-[11px] font-bold text-gray-800 dark:text-gray-200">
              {activeItem.label}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              {activeItem.desc}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </aside>
  );
}