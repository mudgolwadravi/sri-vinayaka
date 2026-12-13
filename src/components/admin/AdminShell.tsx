"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  Clock,
  BadgeIndianRupee,
  Image as ImageIcon,
  Users,
  FileSpreadsheet,
  Settings,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  businessName: string;
  adminEmail: string | null;
  mode: "supabase" | "preview";
  children: React.ReactNode;
}

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/availability", label: "Availability", icon: Clock },
  { href: "/admin/pricing", label: "Pricing & Coupons", icon: BadgeIndianRupee },
  { href: "/admin/content", label: "Content & Media", icon: ImageIcon },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reports", label: "Reports & CSV", icon: FileSpreadsheet },
  { href: "/admin/settings", label: "Business Settings", icon: Settings },
];

export function AdminShell({
  businessName,
  adminEmail,
  mode,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    if (mode === "supabase") {
      const supabase = createBrowserSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      await fetch("/api/auth/preview-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    }
    router.push("/");
    router.refresh();
  };

  const activeItem =
    navItems.find((i) => i.href === pathname) ??
    navItems.find((i) => i.href !== "/admin" && pathname.startsWith(i.href)) ??
    navItems[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      <aside className="lg:w-64 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col justify-between shrink-0">
        <div className="p-5 space-y-6">
          <div className="space-y-1">
            <Link href="/" className="font-display text-xl font-semibold text-foreground block">
              {businessName}
            </Link>
            <p className="text-xs text-muted-foreground">
              Admin Console · {mode === "supabase" ? "Supabase Live" : "Preview Mode"}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-border p-4 space-y-3">
          {adminEmail && <p className="text-xs text-muted-foreground truncate">{adminEmail}</p>}
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline" className="flex-1">
              <Link href="/">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Site
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void handleLogout()}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-border bg-card/70 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            <span>Admin</span>
            <span className="mx-2">/</span>
            <span className="font-medium text-foreground">{activeItem.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/bookings">Manage Bookings</Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}
