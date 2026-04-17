"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { pageFetcher, toggleQuizActive } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Power,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { PageResponse, QuizResponse } from "@/lib/types";

export default function AdminQuizzesPage() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const {
    data: quizPage,
    isLoading,
    mutate,
  } = useSWR<PageResponse<QuizResponse>>(
    `/api/quizzes?page=${page}&size=10`,
    pageFetcher
  );

  const quizzes = quizPage?.data ?? [];

  const handleToggle = useCallback(
    async (id: string) => {
      setTogglingId(id);
      setError("");
      try {
        await toggleQuizActive(id);
        await mutate();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to toggle quiz status"
        );
      } finally {
        setTogglingId(null);
      }
    },
    [mutate]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push("/admin")}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent via-primary to-secondary p-8 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -z-0" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-xl">
              <BookOpen className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tight">Quiz Management</h1>
              <p className="mt-2 text-lg text-white/90 font-medium">
                Activate or deactivate quizzes for students
              </p>
            </div>
          </div>
          {quizPage && (
            <div className="flex items-center gap-2 text-white/80">
              <FileText className="h-4 w-4" />
              <span className="font-semibold">{quizPage.totalElements} total quizzes</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/10 px-5 py-4 text-sm font-bold text-destructive animate-scale-in">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-gradient-to-br from-muted to-muted/50" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <Card className="border-2 border-dashed">
          <CardContent className="p-16 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted mx-auto mb-6">
              <FileText className="h-10 w-10 text-muted-foreground/40" />
            </div>
            <h3 className="text-2xl font-bold mb-3">No Quizzes Found</h3>
            <p className="text-muted-foreground">
              There are no quizzes in the system yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {quizzes.map((quiz, index) => (
            <Card 
              key={quiz.id} 
              accent={quiz.isActive ? "success" : "primary"}
              className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 animate-fade-in-up"
              style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'both' }}
            >
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-5 flex-1">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg transition-transform duration-300 group-hover:scale-110 ${
                    quiz.isActive ? 'gradient-success' : 'bg-muted'
                  }`}>
                    <BookOpen className={`h-7 w-7 ${quiz.isActive ? 'text-white' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold">{quiz.title}</h3>
                      <Badge 
                        variant={quiz.isActive ? "default" : "outline"}
                        className={quiz.isActive ? "bg-green-100 text-green-700 border-green-200" : ""}
                      >
                        {quiz.isActive ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground line-clamp-1">
                      {quiz.description || "No description"}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <span className="font-semibold">{quiz.questions?.length ?? 0} questions</span>
                      {quiz.durationInMins && <span>{quiz.durationInMins} minutes</span>}
                    </div>
                  </div>
                </div>
                <Button
                  variant={quiz.isActive ? "destructive" : "default"}
                  size="lg"
                  onClick={() => handleToggle(quiz.id)}
                  disabled={togglingId === quiz.id}
                  className="ml-4"
                >
                  {togglingId === quiz.id ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <Power className="h-5 w-5 mr-2" />
                      {quiz.isActive ? "Deactivate" : "Activate"}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}

          {/* Pagination */}
          {quizPage && quizPage.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="lg"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              <span className="text-sm font-semibold">
                Page {page + 1} of {quizPage.totalPages}
              </span>
              <Button
                variant="outline"
                size="lg"
                disabled={!quizPage.hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
