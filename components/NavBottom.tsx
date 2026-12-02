"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";

const MAIN_NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/transaksi", label: "Transaksi", icon: "receipt" },
  { href: "/goals", label: "Target", icon: "target" },
  { href: "/dompet", label: "Dompet", icon: "wallet" },
];

const MORE_NAV = [
  { href: "/hutang", label: "Hutang", icon: "file" },
  { href: "/budget", label: "Budget", icon: "pie" },
  { href: "/statistik", label: "Statistik", icon: "chart" },
  { href: "/berulang", label: "Berulang", icon: "repeat" },
  { href: "/pengaturan", label: "Pengaturan", icon: "settings" },
];

const SWIPE_ROUTES = [...MAIN_NAV, ...MORE_NAV];

function Icon({
  name,
  className = "w-6 h-6",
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
    target: (
      <>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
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
    more: (
      <>
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
        <circle cx="5" cy="12" r="1" />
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

export default function NavBottom() {
  const pathname = usePathname();
  const router = useRouter();
  const [showMore, setShowMore] = useState(false);
  const [swipeHint, setSwipeHint] = useState<string | null>(null);

  const navStart = useRef<{ x: number; y: number } | null>(null);
  const sheetStartY = useRef<number | null>(null);
  const didSwipeNav = useRef(false);

  const isMoreActive = MORE_NAV.some((item) => pathname.startsWith(item.href));

  const currentIndex = SWIPE_ROUTES.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );

  function handleNavPointerDown(e: React.PointerEvent<HTMLElement>) {
    didSwipeNav.current = false;
    navStart.current = { x: e.clientX, y: e.clientY };
  }

  function handleNavPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!navStart.current) return;
    const dx = e.clientX - navStart.current.x;
    const dy = e.clientY - navStart.current.y;

    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && currentIndex >= 0 && currentIndex < SWIPE_ROUTES.length - 1) {
        setSwipeHint(`→ ${SWIPE_ROUTES[currentIndex + 1].label}`);
      } else if (dx > 0 && currentIndex > 0) {
        setSwipeHint(`← ${SWIPE_ROUTES[currentIndex - 1].label}`);
      } else {
        setSwipeHint(null);
      }
    }
  }

  function handleNavPointerUp(e: React.PointerEvent<HTMLElement>) {
    if (!navStart.current) return;
    const dx = e.clientX - navStart.current.x;
    const dy = e.clientY - navStart.current.y;
    navStart.current = null;
    setSwipeHint(null);

    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && currentIndex >= 0 && currentIndex < SWIPE_ROUTES.length - 1) {
        didSwipeNav.current = true;
        setShowMore(false);
        router.push(SWIPE_ROUTES[currentIndex + 1].href);
      } else if (dx > 0 && currentIndex > 0) {
        didSwipeNav.current = true;
        setShowMore(false);
        router.push(SWIPE_ROUTES[currentIndex - 1].href);
      }
    }
  }

  function handleSheetPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    sheetStartY.current = e.clientY;
  }

  function handleSheetPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (sheetStartY.current === null) return;
    const dy = e.clientY - sheetStartY.current;
    sheetStartY.current = null;
    if (dy > 65) {
      setShowMore(false);
    }
  }

  return (
    <>
      {swipeHint && (
        <div
          aria-live="polite"
          className="lg:hidden fixed bottom-16 inset-x-0 z-40 flex justify-center pointer-events-none px-4"
        >
          <span className="rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs font-semibold px-3.5 py-1 shadow-md">
            {swipeHint}
          </span>
        </div>
      )}

      <nav
        aria-label="Navigasi bawah (bisa digeser kiri atau kanan)"
        onPointerDown={handleNavPointerDown}
        onPointerMove={handleNavPointerMove}
        onPointerUp={handleNavPointerUp}
        onPointerCancel={() => {
          navStart.current = null;
          setSwipeHint(null);
        }}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-gray-950/95 backdrop-blur-md pb-safe touch-pan-y select-none"
      >
        <div className="grid grid-cols-5">
          {MAIN_NAV.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  if (didSwipeNav.current) {
                    e.preventDefault();
                    didSwipeNav.current = false;
                  }
                }}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] transition ${
                  isActive
                    ? "text-red-600 dark:text-red-500 font-semibold"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                <Icon
                  name={item.icon}
                  className={`w-5 h-5 transition-transform ${
                    isActive ? "scale-110" : ""
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              if (didSwipeNav.current) {
                didSwipeNav.current = false;
                return;
              }
              setShowMore((prev) => !prev);
            }}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] transition cursor-pointer ${
              isMoreActive || showMore
                ? "text-red-600 dark:text-red-500 font-semibold"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            <Icon
              name="more"
              className={`w-5 h-5 transition-transform ${
                isMoreActive || showMore ? "scale-110" : ""
              }`}
            />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>

      {showMore && (
        <div className="lg:hidden fixed inset-0 z-40 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setShowMore(false)}
          />
          <div
            onPointerDown={handleSheetPointerDown}
            onPointerUp={handleSheetPointerUp}
            className="relative w-full max-w-md bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 rounded-t-3xl p-5 pb-8 shadow-2xl touch-none"
          >
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-5" />
            <h3 className="text-sm font-bold mb-4">Menu Lainnya</h3>
            <div className="grid grid-cols-4 gap-3">
              {MORE_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setShowMore(false)}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-950/30 transition group"
                >
                  <Icon
                    name={item.icon}
                    className="w-6 h-6 mb-2 text-gray-600 dark:text-gray-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors"
                  />
                  <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 group-hover:text-red-600 dark:group-hover:text-red-400 text-center">
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}