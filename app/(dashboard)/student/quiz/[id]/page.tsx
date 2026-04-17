"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, startQuizAttempt, submitQuiz } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  XCircle,
  Trophy,
  BookOpen,
  Play,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  QuizResponse,
  StartQuizResponse,
  QuizSubmissionResponse,
  QuizAttemptDTO,
} from "@/lib/types";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

function getOptionText(question: QuizResponse["questions"][0], key: string) {
  switch (key) {
    case "A": return question.optionA;
    case "B": return question.optionB;
    case "C": return question.optionC;
    case "D": return question.optionD;
    default: return "";
  }
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function QuizTakingPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = Array.isArray(params.id) ? params.id[0] : String(params.id);

  const { data: quiz, isLoading } = useSWR<QuizResponse>(
    `/api/quizzes/${quizId}`,
    fetcher
  );
  const { data: attempts } = useSWR<QuizAttemptDTO[]>(
    "/api/attempts/history",
    fetcher
  );

  const [stage, setStage] = useState<"preview" | "taking" | "result">("preview");
  const [attempt, setAttempt] = useState<StartQuizResponse | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizSubmissionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  // ── Timer state ──────────────────────────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasAutoSubmitted = useRef(false);

  const attemptedAlready = (attempts ?? []).some(
    (a) => a.quizId === quizId && a.status === "ATTEMPTED"
  );

  const questions = quiz?.questions ?? [];
  const totalQ = questions.length;
  const progress = totalQ > 0 ? ((currentQ + 1) / totalQ) * 100 : 0;

  // ── Submit handler (declared early so timer can reference it) ─────────
  const handleSubmit = useCallback(async () => {
    if (!attempt) return;
    setSubmitting(true);
    setError("");
    // Stop timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      const answerList = questions
        .filter((q) => answers[q.id] != null)
        .map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id],
        }));
      const res = await submitQuiz({
        attemptId: attempt.attemptId,
        answers: answerList,
      });
      setResult(res);
      setStage("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit quiz");
    } finally {
      setSubmitting(false);
    }
  }, [attempt, answers, questions]);

  // ── Start timer when quiz begins ──────────────────────────────────────
  useEffect(() => {
    if (stage !== "taking" || !quiz?.durationInMins) return;

    const totalSeconds = quiz.durationInMins * 60;
    setTimeLeft(totalSeconds);
    hasAutoSubmitted.current = false;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Time's up — auto-submit once
          if (!hasAutoSubmitted.current) {
            hasAutoSubmitted.current = true;
            clearInterval(timerRef.current!);
            timerRef.current = null;
            handleSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, quiz?.durationInMins]);

  const handleStart = useCallback(async () => {
    setStarting(true);
    setError("");
    try {
      const res = await startQuizAttempt(quizId);
      setAttempt(res);
      setStage("taking");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to start quiz";
      // Permission error means stale JWT — guide the user to re-login
      if (msg.toLowerCase().includes("permission") || msg.includes("403")) {
        setError("Session expired. Please log out and log back in.");
      } else {
        setError(msg);
      }
    } finally {
      setStarting(false);
    }
  }, [quizId]);

  const handleSelectOption = (questionId: string, option: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4">
        <XCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg font-semibold">Quiz not found</p>
        <Button variant="outline" onClick={() => router.push("/student")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  // ── RESULT VIEW ───────────────────────────────────────────────────────
  if (stage === "result" && result) {
    const pct = result.totalQuestions > 0
      ? Math.round((result.correctAnswers / result.totalQuestions) * 100)
      : 0;
    const scoreColor =
      pct >= 80 ? "text-success" : pct >= 50 ? "text-warning" : "text-destructive";
    const scoreBg =
      pct >= 80 ? "bg-success/10" : pct >= 50 ? "bg-warning/10" : "bg-destructive/10";

    return (
      <div className="mx-auto max-w-lg py-10 animate-scale-in">
        <Card className="overflow-hidden">
          <div className="gradient-hero p-8 text-center">
            <div
              className={cn(
                "mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full",
                scoreBg
              )}
            >
              <Trophy className={cn("h-12 w-12", scoreColor)} />
            </div>
            <h1 className="text-3xl font-extrabold text-primary-foreground">
              Quiz Complete!
            </h1>
          </div>
          <CardContent className="flex flex-col items-center gap-6 p-8">
            <div className="text-center">
              <p className={cn("text-6xl font-extrabold tracking-tight", scoreColor)}>
                {pct}%
              </p>
              <p className="mt-1 text-muted-foreground">Your Score</p>
            </div>
            <div className="grid w-full grid-cols-2 gap-4 text-center">
              <div className="rounded-xl bg-success/10 p-4">
                <p className="text-2xl font-bold text-success">{result.correctAnswers}</p>
                <p className="text-xs text-muted-foreground">Correct</p>
              </div>
              <div className="rounded-xl bg-destructive/10 p-4">
                <p className="text-2xl font-bold text-destructive">
                  {result.totalQuestions - result.correctAnswers}
                </p>
                <p className="text-xs text-muted-foreground">Incorrect</p>
              </div>
            </div>
            <div className="flex w-full gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => router.push("/student")}
              >
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Button>
              <Button
                className="flex-1"
                onClick={() => router.push("/student/history")}
              >
                View History
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── PREVIEW (pre-start) VIEW ──────────────────────────────────────────
  if (stage === "preview") {
    return (
      <div className="mx-auto max-w-2xl py-10 animate-fade-in-up">
        <Button
          variant="ghost"
          size="sm"
          className="mb-6"
          onClick={() => router.push("/student")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Quizzes
        </Button>
        <Card className="overflow-hidden">
          <div className="gradient-primary p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <BookOpen className="h-7 w-7 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-primary-foreground">
                  {quiz.title}
                </h1>
                <div className="mt-1 flex items-center gap-3 text-primary-foreground/70">
                  <span>{totalQ} {totalQ === 1 ? "question" : "questions"}</span>
                  {quiz.durationInMins && (
                    <>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {quiz.durationInMins} min
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          <CardContent className="flex flex-col gap-6 p-8">
            {quiz.description && (
              <p className="text-muted-foreground leading-relaxed">
                {quiz.description}
              </p>
            )}
            {quiz.durationInMins && (
              <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-medium text-primary">
                <Clock className="h-4 w-4 shrink-0" />
                This quiz has a {quiz.durationInMins}-minute time limit. The quiz will auto-submit when time expires.
              </div>
            )}
            {attemptedAlready && (
              <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm font-medium text-warning">
                You already attempted this quiz. You can view it in your history.
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                {error}
              </div>
            )}
            <Button
              size="lg"
              onClick={attemptedAlready ? () => router.push("/student/history") : handleStart}
              disabled={starting || totalQ === 0}
            >
              {starting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  {totalQ === 0
                    ? "No Questions Available"
                    : attemptedAlready
                      ? "View History"
                      : "Start Quiz"}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── QUIZ TAKING VIEW ──────────────────────────────────────────────────
  const currentQuestion = questions[currentQ];
  if (!currentQuestion) return null;

  const isTimerWarning = timeLeft !== null && timeLeft <= 60;

  return (
    <div className="mx-auto max-w-3xl py-6">
      {/* Progress bar + timer */}
      <div className="mb-6 flex items-center gap-4">
        <span className="text-sm font-bold text-muted-foreground">
          {currentQ + 1}/{totalQ}
        </span>
        <Progress value={progress} className="flex-1 h-3" />
        <Badge variant="outline" className="shrink-0">
          {Object.keys(answers).length} answered
        </Badge>
        {/* Countdown timer */}
        {timeLeft !== null && (
          <Badge
            variant="outline"
            className={cn(
              "shrink-0 gap-1 font-mono text-sm font-bold transition-colors",
              isTimerWarning
                ? "border-destructive/50 bg-destructive/10 text-destructive animate-pulse"
                : "border-primary/30 bg-primary/5 text-primary"
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            {formatTime(timeLeft)}
          </Badge>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      {/* Question card */}
      <Card className="animate-fade-in-up overflow-hidden">
        <div className="border-b bg-muted/30 px-6 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Question {currentQ + 1}
          </p>
        </div>
        <CardContent className="p-6 lg:p-8">
          <h2 className="text-xl font-bold leading-relaxed">
            {currentQuestion.questionText}
          </h2>

          {/* Options */}
          <div className="mt-6 flex flex-col gap-3">
            {OPTION_KEYS.map((key) => {
              const selected = answers[currentQuestion.id] === key;
              return (
                <button
                  key={key}
                  onClick={() => handleSelectOption(currentQuestion.id, key)}
                  className={cn(
                    "flex items-center gap-4 rounded-xl border-2 px-5 py-4 text-left text-sm font-medium transition-all duration-200",
                    selected
                      ? "border-primary bg-primary/10 text-primary shadow-sm"
                      : "border-border hover:border-primary/40 hover:bg-primary/5"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition-colors",
                      selected
                        ? "gradient-primary text-primary-foreground shadow-sm"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {key}
                  </span>
                  <span className="flex-1">
                    {getOptionText(currentQuestion, key)}
                  </span>
                  {selected && (
                    <CheckCircle className="h-5 w-5 shrink-0 text-primary" />
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between">
        <Button
          variant="outline"
          disabled={currentQ === 0}
          onClick={() => setCurrentQ((prev) => prev - 1)}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        {currentQ < totalQ - 1 ? (
          <Button onClick={() => setCurrentQ((prev) => prev + 1)}>
            Next
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            variant="success"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Submit Quiz
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
