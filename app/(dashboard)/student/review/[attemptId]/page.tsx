"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { getAttemptReview } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Trophy,
  Target,
  Clock,
  MinusCircle,
} from "lucide-react";
import type { ReviewResponse } from "@/lib/types";

export default function ReviewPage() {
  const params = useParams();
  const router = useRouter();
  const attemptId = Array.isArray(params.attemptId)
    ? params.attemptId[0]
    : String(params.attemptId);

  const {
    data: review,
    isLoading,
    error,
  } = useSWR<ReviewResponse>(
    attemptId ? `/api/attempts/${attemptId}/review` : null,
    () => getAttemptReview(attemptId)
  );

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="py-16 text-center">
        <p className="text-destructive mb-4">
          {error instanceof Error ? error.message : "Failed to load review"}
        </p>
        <Button onClick={() => router.push("/student")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const percentage = review.accuracy.toFixed(1);
  const isPassed = review.accuracy >= 50;

  // Calculate unattempted count
  const unattemptedCount = review.answers.filter(
    (a) => a.selectedAnswer === null || a.selectedAnswer === ""
  ).length;
  const wrongCount = review.answers.filter(
    (a) => (a.selectedAnswer !== null && a.selectedAnswer !== "") && !a.isCorrect
  ).length;

  // Format duration between start and end time
  const formatDuration = () => {
    if (!review.startTime || !review.endTime) return null;
    const start = new Date(review.startTime);
    const end = new Date(review.endTime);
    const diffMs = end.getTime() - start.getTime();
    const mins = Math.floor(diffMs / 60000);
    const secs = Math.floor((diffMs % 60000) / 1000);
    return `${mins}m ${secs}s`;
  };

  const duration = formatDuration();

  return (
    <div className="mx-auto max-w-4xl">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push("/student")}
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Dashboard
      </Button>

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight mb-1">
              {review.quizTitle}
            </h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {review.startTime && (
                <span>
                  Started: {new Date(review.startTime).toLocaleString()}
                </span>
              )}
              {review.endTime && (
                <span>
                  Submitted: {new Date(review.endTime).toLocaleString()}
                </span>
              )}
              {duration && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Time taken: {duration}
                </span>
              )}
            </div>
          </div>

          <Badge
            className={
              isPassed
                ? "bg-green-100 text-green-700 border-green-200"
                : "bg-red-100 text-red-700 border-red-200"
            }
          >
            {isPassed ? "Passed" : "Failed"}
          </Badge>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-4 mt-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Trophy className="text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Score</p>
                <p className="text-lg font-bold">
                  {review.totalScore}/{review.maxScore}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <CheckCircle className="text-green-600" />
              <div>
                <p className="text-xs text-muted-foreground">Correct</p>
                <p className="text-lg font-bold text-green-600">
                  {review.correctAnswers}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <XCircle className="text-red-600" />
              <div>
                <p className="text-xs text-muted-foreground">Wrong</p>
                <p className="text-lg font-bold text-red-600">
                  {wrongCount}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Target className="text-blue-600" />
              <div>
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className="text-lg font-bold text-blue-600">
                  {percentage}%
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Unattempted count banner */}
        {unattemptedCount > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
            <MinusCircle className="h-4 w-4 shrink-0" />
            {unattemptedCount} question{unattemptedCount > 1 ? "s were" : " was"} not answered
          </div>
        )}
      </div>

      {/* Questions */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold">Answer Review</h2>

        {review.answers.map((answer, index) => {
          const isUnattempted =
            answer.selectedAnswer === null || answer.selectedAnswer === "";

          const options = [
            { key: "A", value: answer.optionA },
            { key: "B", value: answer.optionB },
            { key: "C", value: answer.optionC },
            { key: "D", value: answer.optionD },
          ];

          const correctAnswers = answer.correctAnswer?.split(",") || [];
          const selectedAnswers = isUnattempted
            ? []
            : answer.selectedAnswer?.split(",") || [];

          return (
            <Card key={answer.questionId}>
              <CardContent className="p-6">
                {/* Question */}
                <div className="flex justify-between mb-4">
                  <div>
                    <p className="text-sm font-bold text-muted-foreground">
                      Question {index + 1}
                    </p>
                    <p className="font-semibold">
                      {answer.questionText}
                    </p>
                  </div>

                  {isUnattempted ? (
                    <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                      Not Answered
                    </Badge>
                  ) : (
                    <Badge
                      className={
                        answer.isCorrect
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }
                    >
                      {answer.isCorrect ? "Correct" : "Wrong"}
                    </Badge>
                  )}
                </div>

                {/* Options */}
                <div className="space-y-2">
                  {options.map((option) => {
                    const isCorrect = correctAnswers.includes(option.key);
                    const isSelected = selectedAnswers.includes(option.key);

                    let className =
                      "p-3 rounded-lg border-2 transition-colors ";
                    let badgeClassName =
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ";

                    if (isSelected && !isCorrect) {
                      // ❌ Wrong selected
                      className += "border-red-500 bg-red-100";
                      badgeClassName += "bg-red-600 text-white";
                    } else if (isSelected && isCorrect) {
                      // ✅ Correct + selected
                      className +=
                        "border-green-600 bg-green-200 ring-2 ring-green-500";
                      badgeClassName += "bg-green-700 text-white";
                    } else if (isCorrect) {
                      // ✅ Correct answer (not selected)
                      className += "border-green-400 bg-green-50";
                      badgeClassName += "bg-green-500 text-white";
                    } else {
                      // ⚪ Default
                      className += "border-gray-200 bg-gray-50";
                      badgeClassName += "bg-gray-300 text-gray-700";
                    }

                    return (
                      <div key={option.key} className={className}>
                        <div className="flex items-center gap-3">
                          <div className={badgeClassName}>{option.key}</div>

                          <span className="flex-1 text-sm">{option.value}</span>

                          {isCorrect && (
                            <CheckCircle className="h-5 w-5 text-green-700" />
                          )}
                          {isSelected && !isCorrect && (
                            <XCircle className="h-5 w-5 text-red-600" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Answer Info */}
                <div className="mt-4 pt-4 border-t text-sm">
                  <p>
                    Your answer:{" "}
                    <span
                      className={
                        isUnattempted
                          ? "text-yellow-600 font-medium"
                          : answer.isCorrect
                          ? "text-green-600 font-medium"
                          : "text-red-600 font-medium"
                      }
                    >
                      {isUnattempted ? "Not answered" : answer.selectedAnswer}
                    </span>
                  </p>
                  <p>
                    Correct answer:{" "}
                    <span className="text-green-600 font-medium">
                      {answer.correctAnswer}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-8 flex gap-3">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => router.push("/student")}
        >
          Back
        </Button>
      </div>
    </div>
  );
}
