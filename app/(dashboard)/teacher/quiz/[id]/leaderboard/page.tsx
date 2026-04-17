"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import type { QuizResponse } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { EnhancedLeaderboard } from "@/components/enhanced-leaderboard";
import { ArrowLeft, Trophy } from "lucide-react";

export default function QuizLeaderboardPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = Array.isArray(params.id) ? params.id[0] : String(params.id);

  const { data: quiz } = useSWR<QuizResponse>(
    `/api/quizzes/${quizId}`,
    fetcher
  );

  return (
    <div className="mx-auto max-w-6xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push(`/teacher/quiz/${quizId}`)}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Quiz
      </Button>

      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-secondary shadow-md">
          <Trophy className="h-5 w-5 text-secondary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Leaderboard
          </h1>
          <p className="text-sm text-muted-foreground">
            {quiz ? quiz.title : "Quiz leaderboard"}
          </p>
        </div>
      </div>

      <EnhancedLeaderboard quizId={quizId} />
    </div>
  );
}

