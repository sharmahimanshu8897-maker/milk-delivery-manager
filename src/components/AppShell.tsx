"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/customers", label: "Customers" },
  { href: "/deliveries", label: "Daily Tracking" },
  { href: "/billing", label: "Billing & Payments" },
  { href: "/reports", label: "Reports" },
];

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        "block rounded-md px-3 py-2 text-sm font-medium transition-colors " +
        (active
          ? "bg-zinc-900 text-white"
          : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900")
      }
    >
      {label}
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-zinc-50">
      <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col md:border-r md:border-zinc-200 md:bg-white">
        <div className="flex items-center gap-2 px-5 py-4">
          <div className="h-9 w-9 rounded-lg bg-zinc-900" />
          <div>
            <div className="text-sm font-semibold text-zinc-900">Milk Delivery</div>
            <div className="text-xs text-zinc-600">Manager</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              active={pathname === item.href}
            />
          ))}
        </nav>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2 md:hidden">
              <div className="h-8 w-8 rounded-lg bg-zinc-900" />
              <div className="text-sm font-semibold">Milk Delivery Manager</div>
            </div>

            <div className="hidden md:block" />

            <div className="md:hidden" />
          </div>

          <div className="md:hidden">
            <div className="flex gap-2 overflow-x-auto border-t border-zinc-200 bg-white px-3 py-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium " +
                    (pathname === item.href
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700")
                  }
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
