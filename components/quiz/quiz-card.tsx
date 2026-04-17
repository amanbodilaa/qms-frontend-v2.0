"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BookOpen, ArrowRight, Clock, CalendarClock, Target } from "lucide-react";
import { CountdownTimer } from "./countdown-timer";
import type { QuizResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface QuizCardProps {
  quiz: QuizResponse;
}

type QuizStatus = "active" | "upcoming" | "expired";

function getQuizStatus(startTime?: string, endTime?: string): QuizStatus {
  if (!startTime || !endTime) return "active";
  const now = Date.now();
  const start = new Date(startTime).getTime();
  const end   = new Date(endTime).getTime();
  if (isNaN(start) || isNaN(end)) return "active";
  if (now < start) return "upcoming";
  if (now > end)   return "expired";
  return "active";
}

export function QuizCard({ quiz }: QuizCardProps) {
  const questionCount = quiz.questions?.length ?? 0;
  const startTime = quiz.startTime;
  const endTime   = quiz.endTime;

  const [status, setStatus] = useState<QuizStatus>(() =>
    getQuizStatus(startTime, endTime)
  );

  // Only depend on the actual date strings, not the whole quiz object
  useEffect(() => {
    if (!startTime || !endTime) return;
    const id = setInterval(() => setStatus(getQuizStatus(startTime, endTime)), 1000);
    return () => clearInterval(id);
  }, [startTime, endTime]);

  const isScheduled = startTime && endTime;

  const statusCfg = {
    active:   { dot: "bg-[#3FB950]", label: "Active",      labelCls: "text-[#3FB950]",  canStart: true  },
    upcoming: { dot: "bg-[#58A6FF]", label: "Upcoming",    labelCls: "text-[#58A6FF]",  canStart: false },
    expired:  { dot: "bg-[#8B949E]", label: "Ended",       labelCls: "text-[#8B949E]",  canStart: false },
  };
  const cfg = statusCfg[status];

  return (
    <div className={cn(
      "panel flex flex-col gap-4 p-5 transition-colors duration-150",
      cfg.canStart ? "hover:border-[#58A6FF]/40" : "opacity-70"
    )}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#58A6FF]/10 border border-[#58A6FF]/20">
          <BookOpen className="h-4 w-4 text-[#58A6FF]" />
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
          <span className={cn("text-xs font-semibold", cfg.labelCls)}>{cfg.label}</span>
        </div>
      </div>

      {/* Title & description */}
      <div className="flex-1">
        <h3 className="text-sm font-semibold text-[hsl(var(--foreground))] leading-snug">
          {quiz.title}
        </h3>
        <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))] line-clamp-2 leading-relaxed">
          {quiz.description || "No description provided."}
        </p>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 text-xs text-[hsl(var(--muted-foreground))]">
        <span className="flex items-center gap-1">
          <Target className="h-3.5 w-3.5" />
          {questionCount} {questionCount === 1 ? "question" : "questions"}
        </span>
        {quiz.durationInMins && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {quiz.durationInMins} min
          </span>
        )}
      </div>

      {/* Schedule countdown */}
      {isScheduled && (
        <div className="rounded-md bg-[hsl(var(--muted))] px-3 py-2 text-xs">
          {status === "upcoming" && quiz.startTime && (
            <div className="flex items-center justify-between">
              <span className="text-[hsl(var(--muted-foreground))]">Starts in</span>
              <CountdownTimer targetDate={quiz.startTime} />
            </div>
          )}
          {status === "active" && quiz.endTime && (
            <div className="flex items-center justify-between">
              <span className="text-[hsl(var(--muted-foreground))]">Ends in</span>
              <CountdownTimer targetDate={quiz.endTime} />
            </div>
          )}
          {status === "expired" && quiz.endTime && (
            <div className="flex items-center gap-1.5 text-[hsl(var(--muted-foreground))]">
              <CalendarClock className="h-3.5 w-3.5" />
              Ended {new Date(quiz.endTime).toLocaleDateString()}
            </div>
          )}
        </div>
      )}

      {/* CTA */}
      {cfg.canStart ? (
        <Link
          href={`/student/quiz/${quiz.id}`}
          className="btn-primary w-full justify-center"
        >
          Start Quiz
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <button
          disabled
          className="btn-secondary w-full justify-center opacity-50 cursor-not-allowed"
        >
          {status === "upcoming" ? "Not started yet" : "Quiz ended"}
        </button>
      )}
    </div>
  );
}
