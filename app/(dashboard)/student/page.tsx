"use client";

import useSWR from "swr";
import { fetcher, pageFetcher } from "@/lib/api";
import { StatsCard } from "@/components/dashboard/stats-card";
import { QuizCard } from "@/components/quiz/quiz-card";
import { BookOpen, Trophy, History, Code2, Target, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { PageResponse, QuizResponse, QuizAttemptDTO } from "@/lib/types";

export default function StudentDashboard() {
  const { data: quizPage, isLoading: quizzesLoading } = useSWR<PageResponse<QuizResponse>>(
    "/api/quizzes?page=0&size=50",
    pageFetcher
  );
  const { data: attempts, isLoading: attemptsLoading } = useSWR<QuizAttemptDTO[]>(
    "/api/attempts/history",
    fetcher
  );
  const { data: codingTests, isLoading: codingTestsLoading } = useSWR<any[]>(
    "/api/coding-tests/my-assignments",
    fetcher
  );

  const quizzes = quizPage?.data ?? [];
  const attemptedQuizIds = new Set(
    (attempts ?? [])
      .filter((a) => a.status === "ATTEMPTED")
      .map((a) => a.quizId)
  );
  const availableQuizzes = quizzes.filter(
    (q) => q.isActive === true && !attemptedQuizIds.has(q.id)
  );
  const attemptCount = attempts?.length ?? 0;

  // score is raw marks, not a percentage
  const avgScore =
    attempts && attempts.length > 0
      ? (attempts.reduce((acc, a) => acc + (a.score ?? 0), 0) / attempts.length).toFixed(1)
      : null;

  const completedCodingTests = (codingTests as any[] | undefined)?.filter((t: any) => t.hasAttempt).length ?? 0;
  const availableCodingTests = (codingTests as any[] | undefined)?.filter((t: any) => {
    if (t.hasAttempt || !t.isActive) return false;
    if (t.startTime && t.endTime) {
      const now = Date.now();
      return now >= new Date(t.startTime).getTime() && now <= new Date(t.endTime).getTime();
    }
    return true;
  }).length ?? 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">

      {/* ── Page header ── */}
      <div>
        <h1 className="text-2xl font-semibold text-[hsl(var(--foreground))]">Dashboard</h1>
        <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
          Track your progress and jump back into learning.
        </p>
      </div>

      {/* ── Stats row ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Available Quizzes"
          value={quizzesLoading ? "—" : availableQuizzes.length}
          icon={BookOpen}
          accent="blue"
        />
        <StatsCard
          title="Quiz Attempts"
          value={attemptsLoading ? "—" : attemptCount}
          icon={History}
          accent="purple"
        />
        <StatsCard
          title="Avg. Score"
          value={attemptsLoading ? "—" : avgScore ?? "N/A"}
          icon={Trophy}
          accent="green"
        />
        <StatsCard
          title="Coding Tests"
          value={codingTestsLoading ? "—" : availableCodingTests}
          icon={Code2}
          accent="amber"
        />
        <StatsCard
          title="Tests Completed"
          value={codingTestsLoading ? "—" : completedCodingTests}
          icon={Target}
          accent="green"
        />
      </div>

      {/* ── Quick actions ── */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/student/coding-tests"
          className="panel p-5 flex items-center justify-between group hover:border-[#58A6FF]/50 transition-colors duration-150"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#58A6FF]/10 border border-[#58A6FF]/20">
              <Code2 className="h-4 w-4 text-[#58A6FF]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[hsl(var(--foreground))]">Coding Tests</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">View your assigned tests</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] group-hover:text-[#58A6FF] transition-colors" />
        </Link>

        <Link
          href="/student/history"
          className="panel p-5 flex items-center justify-between group hover:border-[#3FB950]/50 transition-colors duration-150"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#3FB950]/10 border border-[#3FB950]/20">
              <History className="h-4 w-4 text-[#3FB950]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[hsl(var(--foreground))]">My History</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Review past quiz attempts</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] group-hover:text-[#3FB950] transition-colors" />
        </Link>
      </div>

      {/* ── Available Quizzes ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[hsl(var(--foreground))]">Available Quizzes</h2>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
              Active quizzes you haven't attempted yet
            </p>
          </div>
          <Link
            href="/student/history"
            className="text-xs text-[#58A6FF] hover:underline flex items-center gap-1"
          >
            View history <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {quizzesLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 skeleton rounded-[10px]" />
            ))}
          </div>
        ) : availableQuizzes.length === 0 ? (
          <div className="panel p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[hsl(var(--muted))] mx-auto mb-3">
              <BookOpen className="h-6 w-6 text-[hsl(var(--muted-foreground))]" />
            </div>
            <p className="text-sm font-medium text-[hsl(var(--foreground))]">No quizzes available</p>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              Check back later or review your history.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {availableQuizzes.map((quiz, index) => (
              <div
                key={quiz.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 0.06}s` }}
              >
                <QuizCard quiz={quiz} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
