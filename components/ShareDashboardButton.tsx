"use client";

import { useState } from "react";
import ShareCard from "@/components/ShareCard";

type Props = {
  balance: number;
  income: number;
  expense: number;
  monthLabel: string;
};

export default function ShareDashboardButton({
  balance,
  income,
  expense,
  monthLabel,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium backdrop-blur-sm transition cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </svg>
        <span>Struk / Salin</span>
      </button>

      {open && (
        <ShareCard
          type="dashboard"
          data={{
            balance,
            income,
            expense,
            monthLabel,
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}