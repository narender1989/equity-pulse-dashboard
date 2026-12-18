"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/signals", label: "Signals" },
  { href: "/check", label: "Check a ticker" },
  { href: "/pitch", label: "Pitch list" },
  { href: "/history", label: "Signal history" },
  { href: "/rules", label: "Signal rules" },
];

export default function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = isAdmin ? [...ITEMS, { href: "/import", label: "Import history" }, { href: "/team", label: "Team & access" }] : ITEMS;
  return (
    <nav className="flex flex-row flex-wrap gap-1 md:flex-col">
      {items.map((i) => {
        const on = path === i.href || (i.href === "/signals" && path.startsWith("/stock"));
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${on ? "bg-[#1e3a5f] text-white" : "text-slate-300 hover:bg-white/5"}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
