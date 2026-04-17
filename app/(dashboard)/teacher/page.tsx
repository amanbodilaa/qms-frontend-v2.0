"use client";

import { useCallback } from "react";
import useSWR from "swr";
import Link from "next/link";
import { pageFetcher, toggleQuizActive } from "@/lib/api";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  PlusCircle,
  FileText,
  Eye,
  HelpCircle,
  Clock,
  Power,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileSpreadsheet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PageResponse, QuizResponse } from "@/lib/types";

export default function TeacherDashboard() {
  const { data: quizPage, isLoading, mutate } = useSWR<PageResponse<QuizResponse>>(
    "/api/quizzes?page=0&size=50",
    pageFetcher
  );

  const quizzes = quizPage?.data ?? [];
  const totalQuestions = quizzes.reduce(
    (acc, q) => acc + (q.questions?.length ?? 0),
    0
  );
  const activeCount = quizzes.filter((q) => q.isActive).length;

  const handleToggle = useCallback(
    async (id: string) => {
      try {
        await toggleQuizActive(id);
        await mutate();
      } catch {
        // silently fail – user can retry
      }
    },
    [mutate]
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Teacher Dashboard
          </h1>
          <p className="mt-1 text-muted-foreground">
            Create, manage, and activate your quizzes.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/teacher/create">
            <PlusCircle className="h-5 w-5" />
            Create Quiz
          </Link>
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="group relative overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
          <Link href="/teacher/create" className="absolute inset-0 z-10" />
          <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600 transition-colors group-hover:bg-orange-600 group-hover:text-white">
              <PlusCircle className="h-6 w-6" />
            </div>
            <h3 className="font-bold">Manual Creation</h3>
            <p className="text-xs text-muted-foreground">Traditional step-by-step quiz builder</p>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
          <Link href="/teacher/ai-generate" className="absolute inset-0 z-10" />
          <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 transition-colors group-hover:bg-violet-600 group-hover:text-white">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="font-bold">AI Quiz Generator</h3>
            <p className="text-xs text-muted-foreground">Generate questions instantly from any topic</p>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1 sm:col-span-2 lg:col-span-1">
          <Link href="/teacher/upload" className="absolute inset-0 z-10" />
          <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-100 text-cyan-600 transition-colors group-hover:bg-cyan-600 group-hover:text-white">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <h3 className="font-bold">Excel Import</h3>
            <p className="text-xs text-muted-foreground">Bulk upload questions using spreadsheet</p>
          </CardContent>
        </Card>
      </div>

      {/* Stats */}
      <div className="mb-10 grid gap-4 sm:grid-cols-3">
        <StatsCard
          title="Total Quizzes"
          value={isLoading ? "..." : quizzes.length}
          icon={BookOpen}
          accent="secondary"
        />
        <StatsCard
          title="Active Quizzes"
          value={isLoading ? "..." : activeCount}
          icon={CheckCircle2}
          accent="primary"
        />
        <StatsCard
          title="Total Questions"
          value={isLoading ? "..." : totalQuestions}
          icon={HelpCircle}
          accent="secondary"
        />
      </div>

      {/* Quiz list */}
      <h2 className="mb-4 text-xl font-bold">Your Quizzes</h2>
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            No quizzes yet. Create your first quiz!
          </p>
          <Button asChild>
            <Link href="/teacher/create">
              <PlusCircle className="h-4 w-4" />
              Create Quiz
            </Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {quizzes.map((quiz) => {
            const isActive = !!quiz.isActive;
            return (
              <Card
                key={quiz.id}
                accent="secondary"
                className="group transition-all hover:-translate-y-0.5"
              >
                <CardContent className="flex items-center justify-between p-5">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-lg border transition-colors",
                        isActive
                          ? "bg-[#58A6FF]/15 border-[#58A6FF]/30"
                          : "bg-[hsl(var(--muted))] border-[hsl(var(--border))]"
                      )}
                    >
                      <BookOpen
                        className={cn(
                          "h-5 w-5",
                          isActive ? "text-[#58A6FF]" : "text-muted-foreground"
                        )}
                      />
                    </div>
                    <div>
                      <h3 className="font-bold">{quiz.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {quiz.description || "No description"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {quiz.durationInMins && (
                      <Badge variant="outline" className="gap-1">
                        <Clock className="h-3 w-3" />
                        {quiz.durationInMins} min
                      </Badge>
                    )}
                    <Badge variant="outline">
                      {quiz.questions?.length ?? 0} questions
                    </Badge>
                    {/* Active / Inactive toggle */}
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1 font-semibold",
                        isActive
                          ? "border-green-500/40 bg-green-500/10 text-green-600"
                          : "border-muted-foreground/30 bg-muted/40 text-muted-foreground"
                      )}
                    >
                      {isActive ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      title={isActive ? "Deactivate quiz" : "Activate quiz"}
                      onClick={() => handleToggle(quiz.id)}
                      className={cn(
                        "transition-colors",
                        isActive
                          ? "text-green-600 hover:bg-green-500/10"
                          : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <Power className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/teacher/quiz/${quiz.id}`}>
                        <Eye className="h-4 w-4" />
                        View
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
