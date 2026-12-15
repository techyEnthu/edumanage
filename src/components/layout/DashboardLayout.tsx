"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { cn } from "@/lib/utils";
import { UserRole } from "@/types";
import { Badge } from "@/components/ui/Badge";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Admin Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin"] },
  { label: "Teacher Dashboard", href: "/teacher-dashboard", icon: UserCheck, roles: ["admin", "teacher"] },
  { label: "Student Dashboard", href: "/student-dashboard", icon: GraduationCap, roles: ["admin", "student"] },
  { label: "Students", href: "/students", icon: Users, roles: ["admin", "teacher"] },
  { label: "Teachers", href: "/teachers", icon: UserCheck, roles: ["admin"] },
  { label: "Courses", href: "/courses", icon: BookOpen, roles: ["admin", "teacher", "student"] },
  { label: "Batches", href: "/batches", icon: Layers, roles: ["admin", "teacher"] },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck, roles: ["admin", "teacher"] },
  { label: "Fees & Billing", href: "/fees", icon: CreditCard, roles: ["admin", "student"] },
  { label: "Notices", href: "/notices", icon: Bell, roles: ["admin", "teacher", "student"] },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loginAsRole, logout } = useAuth();
  const { isRefreshing, triggerRefresh } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeRole: UserRole = user?.role ?? "admin";
  const displayName = user?.name ?? "Vikram Malhotra";
  const displayEmail = user?.email ?? "admin@edumanage.in";
  const displayInitials = user?.avatarInitials ?? "VM";

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));

  const handleRoleSwitch = (role: UserRole) => {
    loginAsRole(role);
    setMobileOpen(false);
    if (role === "admin") router.push("/dashboard");
    else if (role === "teacher") router.push("/teacher-dashboard");
    else router.push("/student-dashboard");
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0f172a] text-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">EduManage</span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-indigo-300">
              Institute SaaS
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Switcher for Demo */}
      <div className="px-4 pt-4 pb-2">
        <div className="rounded-xl bg-slate-800/70 p-2 border border-slate-700/60">
          <p className="px-1.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Demo View Role
          </p>
          <div className="grid grid-cols-3 gap-1">
            {(["admin", "teacher", "student"] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={cn(
                  "rounded-lg py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                  activeRole === role
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-400 hover:bg-slate-700/70 hover:text-white"
                )}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {visibleNav.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-slate-400")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Logout */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-800/50 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-300 ring-1 ring-indigo-400/30">
            {displayInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{displayName}</p>
            <p className="truncate text-[11px] text-slate-400">{displayEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span className="font-medium text-slate-700">Academic Year 2026–27</span>
              <span className="text-slate-300">•</span>
              <span>Bengaluru Main Campus</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="indigo" className="capitalize">
              {activeRole} Portal
            </Badge>
            <button
              type="button"
              onClick={triggerRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={cn("h-3.5 w-3.5 text-slate-500", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <Link
              href="/notices"
              className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors"
              aria-label="View notices"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Subtle Prototype Footer */}
        <footer className="border-t border-slate-200/70 bg-white/60 px-6 py-3 text-center text-xs text-slate-400">
          EduManage Institute SaaS • Interactive Frontend Prototype (Mock Data, Supabase-ready architecture)
        </footer>
      </div>
    </div>
  );
}
