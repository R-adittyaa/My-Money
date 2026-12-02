"use client";

import { useEffect, useState } from "react";

export type NavSectionItem = {
  id: string;
  label: string;
};

type Props = {
  items: NavSectionItem[];
};

export default function ScrollProgressNav({ items }: Props) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -60% 0px",
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Navigasi bagian halaman"
      className="fixed right-3 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col items-end gap-2.5 bg-white/85 dark:bg-gray-900/85 backdrop-blur-md border border-gray-200/90 dark:border-gray-800/90 px-2.5 py-3 rounded-2xl shadow-sm"
    >
      {items.map((item, idx) => {
        const isActive = activeId === item.id;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-current={isActive ? "true" : undefined}
            className="group flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <span
              className={`text-[11px] font-medium transition-opacity ${
                isActive
                  ? "opacity-100 text-red-600 dark:text-red-400 font-semibold"
                  : "opacity-0 group-hover:opacity-100 text-gray-600 dark:text-gray-300"
              }`}
            >
              {String(idx + 1).padStart(2, "0")} · {item.label}
            </span>
            <span
              className={`h-2.5 rounded-full transition-all ${
                isActive
                  ? "w-2.5 bg-red-600 ring-4 ring-red-500/20"
                  : "w-2 bg-gray-300 dark:bg-gray-700 group-hover:bg-red-400"
              }`}
            />
          </a>
        );
      })}
    </nav>
  );
}