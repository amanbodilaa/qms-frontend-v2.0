"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard,
  BookOpen,
  History,
  PlusCircle,
  Users,
  FileText,
  LogOut,
  Code2,
  Sparkles,
  X,
  ChevronRight,
} from "lucide-react";
import type { Role } from "@/lib/types";

const navItems: Record<Role, { href: string; label: string; icon: React.ElementType; section?: string }[]> = {
  STUDENT: [
    { href: "/student",               label: "Dashboard",    icon: LayoutDashboard },
    { href: "/student/coding-tests",  label: "Coding Tests", icon: Code2 },
    { href: "/student/history",       label: "My History",   icon: History },
  ],
  TEACHER: [
    { href: "/teacher",               label: "Dashboard",      icon: LayoutDashboard },
    { href: "/teacher/create",        label: "Create Quiz",    icon: PlusCircle,  section: "Content" },
    { href: "/teacher/coding",        label: "Coding Problems",icon: Code2 },
    { href: "/teacher/coding-tests",  label: "Coding Tests",   icon: BookOpen },
    { href: "/teacher/ai-generate",   label: "AI Generate",    icon: Sparkles,    section: "Tools" },
    { href: "/teacher/upload",        label: "Excel Upload",   icon: FileText },
  ],
  ADMIN: [
    { href: "/admin",                 label: "Dashboard",      icon: LayoutDashboard },
    { href: "/admin/users",           label: "Users",          icon: Users,       section: "Manage" },
    { href: "/admin/quizzes",         label: "Quizzes",        icon: FileText },
    { href: "/admin/coding-tests",    label: "Coding Tests",   icon: Code2 },
  ],
};

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, primaryRole, logout } = useAuth();

  if (!primaryRole) return null;

  const items = navItems[primaryRole] || [];

  const roleLabel: Record<Role, string> = {
    STUDENT: "Student",
    TEACHER: "Teacher",
    ADMIN:   "Admin",
  };

  const roleColor: Record<Role, string> = {
    STUDENT: "text-[#58A6FF]",
    TEACHER: "text-[#3FB950]",
    ADMIN:   "text-[#D29922]",
  };

  /* group items by section label */
  const grouped: { section: string | null; items: typeof items }[] = [];
  let currentSection: string | null = null;
  let currentGroup: typeof items = [];

  for (const item of items) {
    const sec = item.section ?? null;
    if (sec !== currentSection) {
      if (currentGroup.length) grouped.push({ section: currentSection, items: currentGroup });
      currentSection = sec;
      currentGroup = [];
    }
    currentGroup.push(item);
  }
  if (currentGroup.length) grouped.push({ section: currentSection, items: currentGroup });

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col",
          "bg-[hsl(var(--sidebar))] border-r border-[hsl(var(--border))]",
          "transition-transform duration-200 lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-[hsl(var(--border))]">
          <Link
            href={`/${primaryRole.toLowerCase()}`}
            className="flex items-center gap-2.5 group"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#58A6FF]/10 border border-[#58A6FF]/30">
              <Code2 className="h-4 w-4 text-[#58A6FF]" />
            </div>
            <span className="text-sm font-semibold text-[hsl(var(--foreground))]">
              QuizPro
            </span>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md hover:bg-[hsl(var(--sidebar-accent))] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User pill */}
        <div className="mx-3 mt-3 mb-1 flex items-center gap-2.5 rounded-md bg-[hsl(var(--sidebar-accent))] px-3 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#58A6FF]/20 text-xs font-bold text-[#58A6FF]">
            {user?.email?.charAt(0).toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[hsl(var(--foreground))]">
              {user?.email ?? "—"}
            </p>
            <p className={cn("text-[11px] font-semibold", roleColor[primaryRole])}>
              {roleLabel[primaryRole]}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
          {grouped.map(({ section, items: groupItems }, groupIdx) => (
            <div key={`${section ?? "root"}-${groupIdx}`}>
              {section && (
                <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-widest text-[hsl(var(--muted-foreground))]">
                  {section}
                </p>
              )}
              <ul className="space-y-0.5">
                {groupItems.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== `/${primaryRole.toLowerCase()}` &&
                      pathname.startsWith(item.href));
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className={cn(
                          "nav-item",
                          isActive && "active"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1">{item.label}</span>
                        {isActive && (
                          <ChevronRight className="h-3.5 w-3.5 text-[#58A6FF]" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Sign out */}
        <div className="border-t border-[hsl(var(--border))] p-2">
          <button
            onClick={() => { logout(); window.location.href = "/login"; }}
            className="nav-item w-full text-[hsl(var(--muted-foreground))] hover:text-[#F85149] hover:bg-[#F85149]/10"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
