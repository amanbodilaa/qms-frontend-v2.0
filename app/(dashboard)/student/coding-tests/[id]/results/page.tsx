"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { CheckCircle, XCircle, Clock, Trophy, ArrowLeft, TrendingUp, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Helpers ─────────────────────────────────────────────── */

/**
 * Parses a date value that may be:
 *  - ISO string: "2024-04-17T10:30:00"
 *  - Array (Jackson default): [2024, 4, 17, 10, 30, 0]
 *  - Already a Date object
 */
function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  // Jackson array format: [year, month, day, hour, minute, second, nano?]
  if (Array.isArray(value) && value.length >= 6) {
    // JS months are 0-indexed, Java months are 1-indexed
    return new Date(value[0], value[1] - 1, value[2], value[3], value[4], value[5]);
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Converts time taken to a human-readable string.
 * Handles:
 *  1. timeTakenSeconds  → plain number in seconds
 *  2. startTime + endTime → ISO string or Jackson array
 *  3. Neither → "N/A"
 */
function formatTimeTaken(attempt: any): string {
  // Case 1: explicit seconds field
  if (typeof attempt.timeTakenSeconds === "number" && attempt.timeTakenSeconds > 0) {
    return secondsToHuman(attempt.timeTakenSeconds);
  }

  // Case 2: derive from timestamps
  if (attempt.startTime && attempt.endTime) {
    const start = parseDate(attempt.startTime);
    const end   = parseDate(attempt.endTime);
    if (start && end && end.getTime() > start.getTime()) {
      const diffSec = Math.floor((end.getTime() - start.getTime()) / 1000);
      return secondsToHuman(diffSec);
    }
  }

  return "N/A";
}

function secondsToHuman(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/**
 * Resolves the per-question submission from whatever shape the backend returns.
 * Handles:
 *  - Map keyed by questionId:  { [questionId]: { status, score, ... } }
 *  - Array of submissions:     [{ questionId, status, score, ... }]
 */
function getQuestionSubmission(attempt: any, questionId: string): any | null {
  if (!attempt) return null;

  // Shape 1: object/map
  if (attempt.questionSubmissions && typeof attempt.questionSubmissions === "object" && !Array.isArray(attempt.questionSubmissions)) {
    return attempt.questionSubmissions[questionId] ?? null;
  }

  // Shape 2: array
  if (Array.isArray(attempt.questionSubmissions)) {
    return attempt.questionSubmissions.find((s: any) => s.questionId === questionId) ?? null;
  }

  // Shape 3: submissions keyed differently
  if (attempt.submissions && typeof attempt.submissions === "object") {
    if (Array.isArray(attempt.submissions)) {
      return attempt.submissions.find((s: any) => s.questionId === questionId) ?? null;
    }
    return attempt.submissions[questionId] ?? null;
  }

  return null;
}

/**
 * Normalises the status string from the backend.
 * Backend may return: "PASSED", "ACCEPTED", "SOLVED", "CORRECT", "FAILED", "WRONG", "PARTIAL", etc.
 */
function resolveStatus(submission: any): "passed" | "partial" | "failed" | "unattempted" {
  if (!submission) return "unattempted";

  const raw = (submission.status ?? "").toUpperCase();

  if (["PASSED", "ACCEPTED", "SOLVED", "CORRECT"].includes(raw)) return "passed";
  if (["PARTIAL", "PARTIAL_CREDIT"].includes(raw)) return "partial";
  if (raw === "") {
    // No status field — infer from score
    const score = submission.score ?? 0;
    if (score >= 100) return "passed";
    if (score > 0)    return "partial";
    return "failed";
  }
  return "failed";
}

function DifficultyBadge({ d }: { d: string }) {
  const cls =
    d === "EASY"   ? "badge-easy"   :
    d === "MEDIUM" ? "badge-medium" :
    d === "HARD"   ? "badge-hard"   : "";
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold", cls)}>
      {d}
    </span>
  );
}

/* ── Page ────────────────────────────────────────────────── */
export default function CodingTestResultsPage() {
  const params = useParams();
  const router = useRouter();
  const testId = String(params.id);

  const { data: test, isLoading: testLoading } = useSWR<any>(
    `/api/coding-tests/${testId}`,
    fetcher
  );

  const { data: attempts, isLoading: attemptsLoading } = useSWR<any[]>(
    `/api/coding-tests/attempts/my-attempts`,
    fetcher
  );

  const { data: leaderboard } = useSWR<any[]>(
    `/api/coding-tests/${testId}/leaderboard`,
    fetcher
  );

  // Match attempt to this test — try every possible field name the backend might use
  const attempt = attempts?.find(
    (a: any) =>
      a.codingTestId === testId ||
      a.testId       === testId ||
      a.codingTest?.id === testId ||
      String(a.codingTestId) === String(testId)
  );

  const myRank =
    leaderboard && attempt
      ? leaderboard.findIndex(
          (e: any) => e.attemptId === attempt.id || e.attemptId === attempt.attemptId
        ) + 1
      : 0;

  /* ── Loading ── */
  if (testLoading || attemptsLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#58A6FF] border-t-transparent" />
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading results…</p>
      </div>
    );
  }

  /* ── Not found ── */
  if (!test || !attempt) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F85149]/10">
          <AlertCircle className="h-6 w-6 text-[#F85149]" />
        </div>
        <p className="text-sm font-medium text-[hsl(var(--foreground))]">Results not found.</p>
        <p className="text-xs text-[hsl(var(--muted-foreground))]">
          The test may not have been submitted yet.
        </p>
        <button
          className="btn-secondary"
          onClick={() => router.push("/student/coding-tests")}
        >
          Back to Tests
        </button>
      </div>
    );
  }

  const scorePercentage  = attempt.score ?? 0;
  const passedQuestions  = attempt.passedQuestions ?? attempt.solvedQuestions ?? 0;
  const totalQuestions   = attempt.totalQuestions ?? test.questions?.length ?? 0;
  const timeTaken        = formatTimeTaken(attempt);

  const overallLabel =
    scorePercentage >= 80 ? "Excellent" :
    scorePercentage >= 60 ? "Good"      : "Needs Improvement";

  const scoreColor =
    scorePercentage >= 80 ? "text-[#3FB950]" :
    scorePercentage >= 60 ? "text-[#D29922]" : "text-[#F85149]";

  const scoreBorderBg =
    scorePercentage >= 80 ? "border-[#3FB950]/30 bg-[#3FB950]/5" :
    scorePercentage >= 60 ? "border-[#D29922]/30 bg-[#D29922]/5" :
                            "border-[#F85149]/30 bg-[#F85149]/5";

  /* ── Render ── */
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">

      {/* Back */}
      <button
        className="btn-secondary px-3 py-1.5 text-xs"
        onClick={() => router.push("/student/coding-tests")}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Tests
      </button>

      {/* Title */}
      <div>
        <h1 className="text-2xl font-semibold text-[hsl(var(--foreground))]">{test.title}</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">Test Results</p>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-4 gap-4">
        {/* Score */}
        <div className={cn("panel p-5 flex flex-col gap-2", scoreBorderBg)}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Score</p>
            <Trophy className={cn("h-4 w-4", scoreColor)} />
          </div>
          <p className={cn("text-3xl font-bold", scoreColor)}>
            {scorePercentage.toFixed(1)}%
          </p>
        </div>

        {/* Questions solved */}
        <div className="panel p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Solved</p>
            <CheckCircle className="h-4 w-4 text-[#3FB950]" />
          </div>
          <p className="text-3xl font-bold text-[hsl(var(--foreground))]">
            {passedQuestions}
            <span className="text-base font-normal text-[hsl(var(--muted-foreground))]">
              /{totalQuestions}
            </span>
          </p>
        </div>

        {/* Time taken */}
        <div className="panel p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Time Taken</p>
            <Clock className="h-4 w-4 text-[#58A6FF]" />
          </div>
          <p className="text-3xl font-bold text-[hsl(var(--foreground))]">{timeTaken}</p>
        </div>

        {/* Rank */}
        <div className="panel p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Rank</p>
            <TrendingUp className="h-4 w-4 text-[#BC8CFF]" />
          </div>
          <p className="text-3xl font-bold text-[hsl(var(--foreground))]">
            {myRank > 0 ? `#${myRank}` : "—"}
          </p>
        </div>
      </div>

      {/* ── Overall status ── */}
      <div className="panel p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-2">
            Overall Status
          </p>
          <span className={cn(
            "inline-flex items-center px-3 py-1 rounded-md text-sm font-semibold",
            scorePercentage >= 80 ? "badge-passed"  :
            scorePercentage >= 60 ? "badge-partial" : "badge-failed"
          )}>
            {overallLabel}
          </span>
        </div>
        <div className="text-right text-xs text-[hsl(var(--muted-foreground))] space-y-1">
          {attempt.endTime && (
            <p>Submitted: {(parseDate(attempt.endTime) ?? new Date()).toLocaleString()}</p>
          )}
          <p>Status: <span className="font-semibold text-[hsl(var(--foreground))]">{attempt.status ?? "COMPLETED"}</span></p>
        </div>
      </div>

      {/* ── Question-wise results ── */}
      <div className="panel p-6 space-y-4">
        <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
          Question-wise Results
        </h2>

        <div className="space-y-3">
          {test.questions?.map((question: any, idx: number) => {
            const sub    = getQuestionSubmission(attempt, question.id);
            const status = resolveStatus(sub);
            const score  = sub?.score ?? 0;
            const passed = sub?.passedTestCases ?? 0;
            const total  = sub?.totalTestCases  ?? 0;

            return (
              <div
                key={question.id}
                className={cn(
                  "rounded-md border p-4 flex items-center justify-between gap-4",
                  status === "passed"      ? "border-[#3FB950]/30 bg-[#3FB950]/5"  :
                  status === "partial"     ? "border-[#D29922]/30 bg-[#D29922]/5"  :
                  status === "failed"      ? "border-[#F85149]/30 bg-[#F85149]/5"  :
                  /* unattempted */          "border-[hsl(var(--border))] bg-[hsl(var(--muted))]/30"
                )}
              >
                {/* Left: icon + title */}
                <div className="flex items-center gap-3 min-w-0">
                  {status === "passed" ? (
                    <CheckCircle className="h-5 w-5 text-[#3FB950] shrink-0" />
                  ) : status === "partial" ? (
                    <AlertCircle className="h-5 w-5 text-[#D29922] shrink-0" />
                  ) : status === "failed" ? (
                    <XCircle className="h-5 w-5 text-[#F85149] shrink-0" />
                  ) : (
                    <span className="h-5 w-5 rounded-full border-2 border-[hsl(var(--border))] shrink-0 inline-block" />
                  )}

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[hsl(var(--foreground))] truncate">
                      {idx + 1}. {question.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <DifficultyBadge d={question.difficulty} />
                      <span className={cn(
                        "text-xs font-semibold",
                        status === "passed"      ? "text-[#3FB950]" :
                        status === "partial"     ? "text-[#D29922]" :
                        status === "failed"      ? "text-[#F85149]" :
                        "text-[hsl(var(--muted-foreground))]"
                      )}>
                        {status === "passed"      ? "Solved"        :
                         status === "partial"     ? "Partial"       :
                         status === "failed"      ? "Wrong Answer"  :
                         "Not Attempted"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: score */}
                <div className="text-right shrink-0">
                  {sub ? (
                    <>
                      <p className={cn("text-xl font-bold", scoreColor)}>
                        {score.toFixed(1)}%
                      </p>
                      {total > 0 && (
                        <p className="text-xs text-[hsl(var(--muted-foreground))]">
                          {passed}/{total} tests
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Leaderboard preview ── */}
      {leaderboard && leaderboard.length > 0 && (
        <div className="panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">Leaderboard</h2>
            <button
              className="btn-secondary px-3 py-1.5 text-xs"
              onClick={() => router.push(`/student/coding-tests/${testId}/leaderboard`)}
            >
              View Full
            </button>
          </div>

          <div className="space-y-2">
            {leaderboard.slice(0, 5).map((entry: any, idx: number) => {
              const isMe =
                entry.attemptId === attempt.id ||
                entry.attemptId === attempt.attemptId;
              return (
                <div
                  key={entry.attemptId ?? idx}
                  className={cn(
                    "flex items-center justify-between rounded-md px-4 py-3 border",
                    isMe
                      ? "bg-[#58A6FF]/10 border-[#58A6FF]/30"
                      : "bg-[hsl(var(--muted))]/40 border-[hsl(var(--border))]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "text-sm font-bold w-7",
                      idx === 0 ? "text-[#D29922]" :
                      idx === 1 ? "text-[hsl(var(--muted-foreground))]" :
                      idx === 2 ? "text-[#D29922]/70" : "text-[hsl(var(--muted-foreground))]"
                    )}>
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[hsl(var(--foreground))]">
                        {entry.studentName ?? entry.userName ?? "Student"}
                        {isMe && (
                          <span className="ml-2 text-xs text-[#58A6FF] font-semibold">(You)</span>
                        )}
                      </p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">
                        {entry.passedQuestions ?? 0}/{entry.totalQuestions ?? totalQuestions} solved
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[hsl(var(--foreground))]">
                    {entry.score?.toFixed(1)}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Actions ── */}
      <div className="flex gap-3">
        <button
          className="btn-secondary"
          onClick={() => router.push("/student/coding-tests")}
        >
          Back to Tests
        </button>
        {leaderboard && leaderboard.length > 0 && (
          <button
            className="btn-primary"
            onClick={() => router.push(`/student/coding-tests/${testId}/leaderboard`)}
          >
            View Leaderboard
          </button>
        )}
      </div>
    </div>
  );
}
