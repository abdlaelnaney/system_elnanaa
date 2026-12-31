"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "اليوم", exact: true },
  { href: "/dashboard/workouts", label: "التمرين" },
  { href: "/dashboard/nutrition", label: "التغذية" },
  { href: "/dashboard/progress", label: "التطور" },
  { href: "/dashboard/account", label: "حسابي" },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#0c0d0f] text-[#f5f2eb]" dir="rtl">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <nav
          aria-label="أقسام بوابة المتدرب"
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#14161a] p-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  isActive
                    ? "rounded-xl bg-[#f5f2eb] px-4 py-2 text-sm font-bold text-[#0c0d0f] transition"
                    : "rounded-xl px-4 py-2 text-sm font-medium text-[#f5f2eb]/75 transition hover:bg-white/5 hover:text-[#f5f2eb]"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </div>
  );
}
