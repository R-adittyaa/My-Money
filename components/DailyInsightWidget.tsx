"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { useEffect, useState, MouseEvent } from "react";
import confetti from "canvas-confetti";
import { MoodType } from "@/lib/insight-config";

type Props = {
  mood: MoodType;
  title: string;
  message: string;
  todayNet: number;
};

export default function DailyInsightWidget({
  mood,
  title,
  message,
  todayNet,
}: Props) {
  const prefersReducedMotion = useReducedMotion();
  const [hasMounted, setHasMounted] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x, { stiffness: 260, damping: 24 });
  const mouseYSpring = useSpring(y, { stiffness: 260, damping: 24 });

  const enableTilt = hasMounted && !prefersReducedMotion;

  const rotateX = useTransform(
    mouseYSpring,
    [-0.5, 0.5],
    enableTilt ? ["3.5deg", "-3.5deg"] : ["0deg", "0deg"]
  );
  const rotateY = useTransform(
    mouseXSpring,
    [-0.5, 0.5],
    enableTilt ? ["-3.5deg", "3.5deg"] : ["0deg", "0deg"]
  );

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!enableTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  useEffect(() => {
    if (!hasMounted || prefersReducedMotion) return;
    if (mood === "happy" || mood === "excellent") {
      const timer = setTimeout(() => {
        confetti({
          particleCount: mood === "excellent" ? 90 : 50,
          spread: 65,
          origin: { y: 0.15 },
          colors: ["#22c55e", "#10b981", "#fbbf24", "#3b82f6"],
          disableForReducedMotion: true,
        });
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [hasMounted, mood, prefersReducedMotion]);

  const config: Record<
    MoodType,
    {
      bg: string;
      border: string;
      text: string;
      iconColor: string;
      iconBg: string;
      blob: string;
    }
  > = {
    excellent: {
      bg: "bg-indigo-50/90 dark:bg-indigo-950/35",
      border: "border-indigo-200/90 dark:border-indigo-800/70",
      text: "text-indigo-950 dark:text-indigo-100",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg:
        "bg-indigo-100 dark:bg-indigo-900/50 border-indigo-200/80 dark:border-indigo-700/60",
      blob: "bg-indigo-400/15 dark:bg-indigo-500/10",
    },
    happy: {
      bg: "bg-emerald-50/90 dark:bg-emerald-950/35",
      border: "border-emerald-200/90 dark:border-emerald-800/70",
      text: "text-emerald-950 dark:text-emerald-100",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg:
        "bg-emerald-100 dark:bg-emerald-900/50 border-emerald-200/80 dark:border-emerald-700/60",
      blob: "bg-emerald-400/15 dark:bg-emerald-500/10",
    },
    neutral: {
      bg: "bg-white dark:bg-gray-900",
      border: "border-gray-200/90 dark:border-gray-800/90",
      text: "text-gray-900 dark:text-gray-100",
      iconColor: "text-gray-600 dark:text-gray-400",
      iconBg:
        "bg-gray-100 dark:bg-gray-800 border-gray-200/80 dark:border-gray-700/70",
      blob: "bg-gray-300/15 dark:bg-gray-700/10",
    },
    impas: {
      bg: "bg-sky-50/90 dark:bg-sky-950/35",
      border: "border-sky-200/90 dark:border-sky-800/70",
      text: "text-sky-950 dark:text-sky-100",
      iconColor: "text-sky-600 dark:text-sky-400",
      iconBg:
        "bg-sky-100 dark:bg-sky-900/50 border-sky-200/80 dark:border-sky-700/60",
      blob: "bg-sky-400/15 dark:bg-sky-500/10",
    },
    boros: {
      bg: "bg-amber-50/90 dark:bg-amber-950/35",
      border: "border-amber-200/90 dark:border-amber-800/70",
      text: "text-amber-950 dark:text-amber-100",
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg:
        "bg-amber-100 dark:bg-amber-900/50 border-amber-200/80 dark:border-amber-700/60",
      blob: "bg-amber-400/15 dark:bg-amber-500/10",
    },
    defisit: {
      bg: "bg-rose-50/90 dark:bg-rose-950/35",
      border: "border-rose-200/90 dark:border-rose-800/70",
      text: "text-rose-950 dark:text-rose-100",
      iconColor: "text-rose-600 dark:text-rose-400",
      iconBg:
        "bg-rose-100 dark:bg-rose-900/50 border-rose-200/80 dark:border-rose-700/60",
      blob: "bg-rose-400/15 dark:bg-rose-500/10",
    },
  };

  const current = config[mood];

  const renderIcon = () => {
    const className = `w-6 h-6 sm:w-7 sm:h-7 ${current.iconColor}`;
    switch (mood) {
      case "excellent":
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        );
      case "happy":
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
            <polyline points="16 7 22 7 22 13" />
          </svg>
        );
      case "impas":
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3v18" />
            <path d="M5 8l7-5 7 5" />
            <path d="M5 16l7 5 7-5" />
          </svg>
        );
      case "boros":
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
          </svg>
        );
      case "defisit":
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        );
      default:
        return (
          <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        );
    }
  };

  return (
    <motion.div
      style={{
        rotateX,
        rotateY,
        transformStyle: enableTilt ? "preserve-3d" : undefined,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center gap-4 ${current.bg} ${current.border}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full blur-2xl ${current.blob}`}
      />

      <div
        className={`relative shrink-0 flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border ${current.iconBg}`}
      >
        {renderIcon()}
      </div>

      <div className="min-w-0 flex-1">
        <h2
          className={`font-bold text-sm sm:text-base tracking-tight ${current.text}`}
        >
          {title}
        </h2>
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
          {message}
        </p>
      </div>

      {mood !== "neutral" && (
        <div className="hidden sm:flex flex-col items-end shrink-0 rounded-xl bg-white/80 dark:bg-gray-900/80 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2">
          <span className="text-[10px] uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400 font-semibold">
            Hari ini
          </span>
          <span
            className={`text-sm font-bold tabular-nums tracking-tight mt-0.5 ${
              todayNet >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {todayNet >= 0 ? "+" : "-"}Rp{" "}
            {Math.abs(todayNet).toLocaleString("id-ID")}
          </span>
        </div>
      )}
    </motion.div>
  );
}