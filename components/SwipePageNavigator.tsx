"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export type SwipeRouteItem = {
  href: string;
  label: string;
};

type Props = {
  routes: SwipeRouteItem[];
  thresholdPx?: number;
};

const INTERACTIVE_SELECTOR =
  "input, textarea, select, option, [role='dialog'], [aria-modal='true'], [data-no-swipe='true']";

function hasHorizontalScrollAncestor(el: HTMLElement | null): boolean {
  let curr: HTMLElement | null = el;
  while (curr && curr !== document.body) {
    const style = window.getComputedStyle(curr);
    const overflowX = style.overflowX;
    if (
      (overflowX === "auto" || overflowX === "scroll") &&
      curr.scrollWidth > curr.clientWidth + 4
    ) {
      return true;
    }
    curr = curr.parentElement;
  }
  return false;
}

export default function SwipePageNavigator({
  routes,
  thresholdPx = 90,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [deltaX, setDeltaX] = useState(0);
  const [hintLabel, setHintLabel] = useState<string | null>(null);

  const startPos = useRef<{ x: number; y: number } | null>(null);
  const activePointerId = useRef<number | null>(null);
  const wheelAccumX = useRef(0);
  const wheelResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelCooldown = useRef(false);

  const currentIndex = routes.findIndex((r) =>
    r.href === "/" ? pathname === "/" : pathname.startsWith(r.href)
  );

  const prevRoute = currentIndex > 0 ? routes[currentIndex - 1] : null;
  const nextRoute =
    currentIndex >= 0 && currentIndex < routes.length - 1
      ? routes[currentIndex + 1]
      : null;

  useEffect(() => {
    function resetGesture() {
      startPos.current = null;
      activePointerId.current = null;
      setDeltaX(0);
      setHintLabel(null);
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType === "mouse" && e.buttons !== 1) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest(INTERACTIVE_SELECTOR)) return;
      if (hasHorizontalScrollAncestor(target)) return;

      startPos.current = { x: e.clientX, y: e.clientY };
      activePointerId.current = e.pointerId;
    }

    function onPointerMove(e: PointerEvent) {
      if (!startPos.current || activePointerId.current !== e.pointerId) return;

      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;

      if (Math.abs(dy) > Math.abs(dx) * 1.15 && Math.abs(dy) > 16) {
        resetGesture();
        return;
      }

      if (Math.abs(dx) < 12) return;

      const clamped = Math.max(-160, Math.min(160, dx));
      setDeltaX(clamped);

      if (dx < -thresholdPx && nextRoute) {
        setHintLabel(`→ ${nextRoute.label}`);
      } else if (dx > thresholdPx && prevRoute) {
        setHintLabel(`← ${prevRoute.label}`);
      } else {
        setHintLabel(null);
      }
    }

    function onPointerUp(e: PointerEvent) {
      if (!startPos.current || activePointerId.current !== e.pointerId) return;

      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;
      const isHorizontalIntent = Math.abs(dx) > Math.abs(dy) * 1.4;

      if (isHorizontalIntent && dx < -thresholdPx && nextRoute) {
        router.push(nextRoute.href);
      } else if (isHorizontalIntent && dx > thresholdPx && prevRoute) {
        router.push(prevRoute.href);
      }

      resetGesture();
    }

    function onWheel(e: WheelEvent) {
      if (wheelCooldown.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest(INTERACTIVE_SELECTOR)) return;
      if (hasHorizontalScrollAncestor(target)) return;

      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return;

      wheelAccumX.current += e.deltaX;

      if (wheelResetTimer.current) clearTimeout(wheelResetTimer.current);
      wheelResetTimer.current = setTimeout(() => {
        wheelAccumX.current = 0;
      }, 180);

      const wheelThreshold = 140;
      if (wheelAccumX.current > wheelThreshold && nextRoute) {
        wheelAccumX.current = 0;
        wheelCooldown.current = true;
        router.push(nextRoute.href);
        setTimeout(() => {
          wheelCooldown.current = false;
        }, 450);
      } else if (wheelAccumX.current < -wheelThreshold && prevRoute) {
        wheelAccumX.current = 0;
        wheelCooldown.current = true;
        router.push(prevRoute.href);
        setTimeout(() => {
          wheelCooldown.current = false;
        }, 450);
      }
    }

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", resetGesture, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", resetGesture);
      window.removeEventListener("wheel", onWheel);
      if (wheelResetTimer.current) clearTimeout(wheelResetTimer.current);
    };
  }, [nextRoute, prevRoute, router, thresholdPx]);

  if (!hintLabel && Math.abs(deltaX) < 24) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4"
    >
      <div className="rounded-full bg-gray-900/90 dark:bg-gray-100/95 text-white dark:text-gray-900 border border-white/15 dark:border-black/10 px-4 py-1.5 text-xs font-semibold tabular-nums shadow-lg backdrop-blur-[2px]">
        {hintLabel ??
          (deltaX < 0
            ? "Geser lagi untuk lanjut..."
            : "Geser lagi untuk kembali...")}
      </div>
    </div>
  );
}