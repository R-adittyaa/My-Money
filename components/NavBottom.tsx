"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const MAIN_NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/transaksi", label: "Transaksi", icon: "receipt" },
  { href: "/goals", label: "Target", icon: "target" },
  { href: "/dompet", label: "Dompet", icon: "wallet" },
];

const ORBIT_NAV = [
  { href: "/hutang", label: "Hutang", icon: "file" },
  { href: "/budget", label: "Budget", icon: "pie" },
  { href: "/statistik", label: "Statistik", icon: "chart" },
  { href: "/berulang", label: "Berulang", icon: "repeat" },
  { href: "/pengaturan", label: "Setelan", icon: "settings" },
];

const SWIPE_ROUTES = [...MAIN_NAV, ...ORBIT_NAV];

function Icon({
  name,
  className = "w-5 h-5",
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
    grid: (
      <>
        <rect width="7" height="7" x="3" y="3" rx="1.5" />
        <rect width="7" height="7" x="14" y="3" rx="1.5" />
        <rect width="7" height="7" x="14" y="14" rx="1.5" />
        <rect width="7" height="7" x="3" y="14" rx="1.5" />
      </>
    ),
    close: (
      <>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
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
  const [radialOpen, setRadialOpen] = useState(false);
  const [swipeHint, setSwipeHint] = useState<string | null>(null);

  const navStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipeNav = useRef(false);

  const isOrbitActive = ORBIT_NAV.some((item) => pathname.startsWith(item.href));
  const currentIndex = SWIPE_ROUTES.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );

  useEffect(() => {
    document.body.dataset.radialMenuOpen = radialOpen ? "true" : "false";
    return () => {
      document.body.dataset.radialMenuOpen = "false";
    };
  }, [radialOpen]);

  function handleNavPointerDown(e: React.PointerEvent<HTMLElement>) {
    didSwipeNav.current = false;
    navStart.current = { x: e.clientX, y: e.clientY };
  }

  function handleNavPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!navStart.current) return;
    const dx = e.clientX - navStart.current.x;
    const dy = e.clientY - navStart.current.y;

    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.3) {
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
        setRadialOpen(false);
        router.push(SWIPE_ROUTES[currentIndex + 1].href);
      } else if (dx > 0 && currentIndex > 0) {
        didSwipeNav.current = true;
        setRadialOpen(false);
        router.push(SWIPE_ROUTES[currentIndex - 1].href);
      }
    }
  }

  const startAngleDeg = -162;
  const endAngleDeg = -18;
  const radius = 122;

  return (
    <>
      {swipeHint && (
        <div
          aria-live="polite"
          className="lg:hidden fixed bottom-20 inset-x-0 z-50 flex justify-center pointer-events-none px-4"
        >
          <span className="rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs font-semibold px-3.5 py-1 shadow-md">
            {swipeHint}
          </span>
        </div>
      )}

      {/* Radial Orbital Overlay di atas FAB */}
      <AnimatePresence>
        {radialOpen && (
          <div
            data-more-menu="true"
            data-open="true"
            className="lg:hidden fixed inset-0 z-50"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRadialOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50">
              {ORBIT_NAV.map((item, idx) => {
                const step =
                  ORBIT_NAV.length > 1
                    ? (endAngleDeg - startAngleDeg) / (ORBIT_NAV.length - 1)
                    : 0;
                const rad = ((startAngleDeg + step * idx) * Math.PI) / 180;
                const targetX = Math.cos(rad) * radius;
                const targetY = Math.sin(rad) * radius;
                const active = pathname.startsWith(item.href);

                return (
                  <motion.div
                    key={item.href}
                    initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                    animate={{ x: targetX, y: targetY, scale: 1, opacity: 1 }}
                    exit={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 360,
                      damping: 24,
                      delay: idx * 0.03,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <Link
                      href={item.href}
                      onClick={() => setRadialOpen(false)}
                      className={`flex flex-col items-center justify-center w-16 h-16 rounded-2xl border shadow-xl transition-transform active:scale-95 ${
                        active
                          ? "bg-red-600 border-red-500 text-white"
                          : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100"
                      }`}
                    >
                      <Icon
                        name={item.icon}
                        className={`w-5 h-5 mb-1 ${
                          active ? "text-white" : "text-red-600 dark:text-red-400"
                        }`}
                      />
                      <span className="text-[10px] font-semibold leading-none">
                        {item.label}
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </AnimatePresence>

      <nav
        aria-label="Navigasi bawah"
        onPointerDown={handleNavPointerDown}
        onPointerMove={handleNavPointerMove}
        onPointerUp={handleNavPointerUp}
        onPointerCancel={() => {
          navStart.current = null;
          setSwipeHint(null);
        }}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-gray-950/95 backdrop-blur-md pb-safe touch-pan-y select-none"
      >
        <div className="grid grid-cols-5 items-center">
          {MAIN_NAV.slice(0, 2).map((item) => {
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

          <div className="flex justify-center">
            <button
              type="button"
              aria-expanded={radialOpen}
              aria-label={radialOpen ? "Tutup menu radial" : "Buka menu radial"}
              onClick={() => {
                if (didSwipeNav.current) {
                  didSwipeNav.current = false;
                  return;
                }
                setRadialOpen((prev) => !prev);
              }}
              className={`-mt-4 flex flex-col items-center justify-center w-12 h-12 rounded-2xl shadow-lg border transition-transform active:scale-95 cursor-pointer ${
                radialOpen || isOrbitActive
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-gray-900 dark:bg-gray-100 border-gray-800 dark:border-gray-200 text-white dark:text-gray-900"
              }`}
            >
              <motion.span
                animate={{ rotate: radialOpen ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <Icon name={radialOpen ? "close" : "grid"} className="w-5 h-5" />
              </motion.span>
            </button>
          </div>

          {MAIN_NAV.slice(2).map((item) => {
            const isActive = pathname.startsWith(item.href);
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
        </div>
      </nav>
    </>
  );
}