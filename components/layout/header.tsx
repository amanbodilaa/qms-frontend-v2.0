"use client";

import { useAuth } from "@/lib/auth-context";
import { Menu } from "lucide-react";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

interface HeaderProps {
  onMenuClick: () => void;
}

const roleConfig: Record<Role, { label: string; color: string; bg: string }> = {
  STUDENT: { label: "Student",  color: "text-[#58A6FF]", bg: "bg-[#58A6FF]/10 border-[#58A6FF]/30" },
  TEACHER: { label: "Teacher",  color: "text-[#3FB950]", bg: "bg-[#3FB950]/10 border-[#3FB950]/30" },
  ADMIN:   { label: "Admin",    color: "text-[#D29922]", bg: "bg-[#D29922]/10 border-[#D29922]/30" },
};

export function Header({ onMenuClick }: HeaderProps) {
  const { user, primaryRole } = useAuth();
  const cfg = primaryRole ? roleConfig[primaryRole] : null;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 backdrop-blur-md px-4 lg:px-6">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-md hover:bg-[hsl(var(--muted))] transition-colors"
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumb-style title */}
        <div className="hidden sm:flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
          <span className="font-medium text-[hsl(var(--foreground))]">QuizPro</span>
          {primaryRole && (
            <>
              <span className="text-[hsl(var(--border))]">/</span>
              <span>{roleConfig[primaryRole]?.label} Portal</span>
            </>
          )}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <NotificationBell />

        {/* Role badge */}
        {cfg && (
          <span className={cn(
            "hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border",
            cfg.bg, cfg.color
          )}>
            {cfg.label}
          </span>
        )}

        {/* Avatar */}
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#58A6FF]/15 border border-[#58A6FF]/30 text-xs font-bold text-[#58A6FF] select-none">
          {user?.email?.charAt(0).toUpperCase() ?? "?"}
        </div>
      </div>
    </header>
  );
}
