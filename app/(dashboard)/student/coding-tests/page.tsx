"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import {
  BookOpen, Clock, CheckCircle, Play, CalendarClock,
  AlertCircle, Lock, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Status resolution ───────────────────────────────────── */
type TestStatus = "completed" | "active" | "upcoming" | "expired" | "inactive";

function getTestStatus(test: any): TestStatus {
  // hasAttempt: true  →  student already submitted → completed
  if (test.hasAttempt) return "completed";

  if (!test.isActive) return "inactive";

  if (test.startTime && test.endTime) {
    const now   = Date.now();
    const start = new Date(test.startTime).getTime();
    const end   = new Date(test.endTime).getTime();
    if (now < start) return "upcoming";
    if (now > end)   return "expired";
    return "active";
  }

  return "active";
}

const STATUS_CFG: Record<TestStatus, {
  dot: string;
  label: string;
  labelCls: string;
  canStart: boolean;
}> = {
  completed: { dot: "bg-[#3FB950]", label: "Completed",   labelCls: "text-[#3FB950]",  canStart: false },
  active:    { dot: "bg-[#58A6FF]", label: "Active",      labelCls: "text-[#58A6FF]",  canStart: true  },
  upcoming:  { dot: "bg-[#D29922]", label: "Upcoming",    labelCls: "text-[#D29922]",  canStart: false },
  expired:   { dot: "bg-[hsl(var(--muted-foreground))]", label: "Expired", labelCls: "text-[hsl(var(--muted-foreground))]", canStart: false },
  inactive:  { dot: "bg-[hsl(var(--muted-foreground))]", label: "Inactive", labelCls: "text-[hsl(var(--muted-foreground))]", canStart: false },
};

/* ── Page ────────────────────────────────────────────────── */
export default function StudentCodingTestsPage() {
  const router = useRouter();
  const { data: tests, isLoading } = useSWR<any[]>(
    "/api/coding-tests/my-assignments",
    fetcher
  );

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#58A6FF] border-t-transparent" />
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading tests…</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-[hsl(var(--foreground))]">My Coding Tests</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">
          View and attempt your assigned coding tests
        </p>
      </div>

      {/* List */}
      {tests && tests.length > 0 ? (
        <div className="space-y-3">
          {tests.map((test: any) => {
            const status = getTestStatus(test);
            const cfg    = STATUS_CFG[status];

            return (
              <div
                key={test.id}
                className={cn(
                  "panel p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors duration-150",
                  cfg.canStart && "hover:border-[#58A6FF]/40 cursor-pointer"
                )}
              >
                {/* Icon */}
                <div className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-md border",
                  status === "completed"
                    ? "bg-[#3FB950]/10 border-[#3FB950]/25"
                    : status === "active"
                    ? "bg-[#58A6FF]/10 border-[#58A6FF]/25"
                    : "bg-[hsl(var(--muted))] border-[hsl(var(--border))]"
                )}>
                  {status === "completed"
                    ? <CheckCircle className="h-5 w-5 text-[#3FB950]" />
                    : status === "active"
                    ? <Play className="h-5 w-5 text-[#58A6FF]" />
                    : status === "upcoming"
                    ? <CalendarClock className="h-5 w-5 text-[#D29922]" />
                    : <Lock className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-[hsl(var(--foreground))] truncate">
                      {test.title}
                    </h3>
                    {/* Status dot + label */}
                    <span className="flex items-center gap-1.5">
                      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
                      <span className={cn("text-xs font-semibold", cfg.labelCls)}>
                        {cfg.label}
                      </span>
                    </span>
                  </div>

                  <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-1 mb-2">
                    {test.description || "No description"}
                  </p>

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[hsl(var(--muted-foreground))]">
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {test.totalQuestions ?? 0} questions
                    </span>
                    {test.durationInMins && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {test.durationInMins} min
                      </span>
                    )}
                    {test.startTime && (
                      <span className="flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {new Date(test.startTime).toLocaleString()} –{" "}
                        {test.endTime ? new Date(test.endTime).toLocaleString() : ""}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action */}
                <div className="shrink-0">
                  {status === "completed" ? (
                    <button
                      className="btn-secondary px-4 py-2 text-xs"
                      onClick={() => router.push(`/student/coding-tests/${test.id}/results`)}
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-[#3FB950]" />
                      View Results
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  ) : status === "active" ? (
                    <button
                      className="btn-primary px-4 py-2 text-xs"
                      onClick={() => router.push(`/student/coding-tests/${test.id}/attempt`)}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Start Test
                    </button>
                  ) : status === "upcoming" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D29922] bg-[#D29922]/10 border border-[#D29922]/25 px-3 py-1.5 rounded-md">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Not started yet
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-3 py-1.5 rounded-md">
                      <Lock className="h-3.5 w-3.5" />
                      {status === "expired" ? "Expired" : "Unavailable"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel p-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[hsl(var(--muted))] mx-auto mb-3">
            <BookOpen className="h-6 w-6 text-[hsl(var(--muted-foreground))]" />
          </div>
          <p className="text-sm font-medium text-[hsl(var(--foreground))]">No coding tests assigned</p>
          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
            Your teacher hasn't assigned any coding tests yet.
          </p>
        </div>
      )}
    </div>
  );
}
