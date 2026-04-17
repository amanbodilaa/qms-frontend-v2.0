"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, startCodingTest, submitCodingTest, runCode, submitCode } from "@/lib/api";
import { CodeEditor } from "@/components/coding/code-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Play, Send, CheckCircle, XCircle, Clock,
  AlertCircle, ArrowLeft, ArrowRight, MemoryStick,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Code templates ─────────────────────────────────────── */
const CODE_TEMPLATES: Record<string, string> = {
  java: `public class Main {
    public static void main(String[] args) {
        // Your code here
    }
}`,
  python: `def solution():
    # Your code here
    pass

if __name__ == "__main__":
    solution()`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Your code here
    return 0;
}`,
  c: `#include <stdio.h>

int main() {
    // Your code here
    return 0;
}`,
  javascript: `function solution() {
    // Your code here
}

solution();`,
};

type QStatus = "solved" | "attempted" | "unsolved";

/* ── Helpers ─────────────────────────────────────────────── */
function formatTime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function DifficultyBadge({ d }: { d: string }) {
  const cls =
    d === "EASY"   ? "badge-easy"   :
    d === "MEDIUM" ? "badge-medium" :
    d === "HARD"   ? "badge-hard"   : "";
  return <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold", cls)}>{d}</span>;
}

/* ── Page ────────────────────────────────────────────────── */
export default function CodingTestAttemptPage() {
  const params = useParams();
  const router = useRouter();
  const testId = String(params.id);

  /* ── Attempt bootstrap ──────────────────────────────────
     We start the test ONCE using a ref-guarded imperative call,
     not via SWR, to avoid SWR re-firing the POST on re-renders.
  ─────────────────────────────────────────────────────────── */
  const startedRef = useRef(false);
  const [attemptId,     setAttemptId]     = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [startError,    setStartError]    = useState("");
  const [starting,      setStarting]      = useState(true);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    startCodingTest(testId)
      .then((res) => {
        setAttemptId(res.attemptId);
        if (res.durationInMins) setTimeRemaining(res.durationInMins * 60);
      })
      .catch((e) => setStartError(e instanceof Error ? e.message : "Failed to start test"))
      .finally(() => setStarting(false));
  }, [testId]);

  /* ── Fetch test data (questions) — fires immediately ─── */
  const { data: testData, isLoading: testLoading } = useSWR<any>(
    `/api/coding-tests/${testId}`,
    fetcher,
    { revalidateOnFocus: false }
  );

  /* ── Per-question state ─────────────────────────────── */
  const [currentIdx,       setCurrentIdx]       = useState(0);
  const [code,             setCode]             = useState(CODE_TEMPLATES.java);
  const [language,         setLanguage]         = useState("java");
  const [running,          setRunning]          = useState(false);
  const [submitting,       setSubmitting]       = useState(false);
  const [result,           setResult]           = useState<any>(null);
  const [codeError,        setCodeError]        = useState("");
  const [submissionIds,    setSubmissionIds]    = useState<Record<string, string>>({});
  const [questionStatuses, setQuestionStatuses] = useState<Record<string, QStatus>>({});
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);

  const questions      = testData?.questions ?? [];
  const currentQuestion = questions[currentIdx] ?? null;
  const currentQId     = currentQuestion?.id ?? null;

  /* ── Load saved code when question or language changes ── */
  useEffect(() => {
    if (!currentQId) return;
    const saved = localStorage.getItem(`test_${testId}_q_${currentQId}_${language}`);
    setCode(saved ?? CODE_TEMPLATES[language] ?? "");
    setResult(null);
    setCodeError("");
  }, [currentQId, language, testId]);

  /* ── Timer ──────────────────────────────────────────── */
  // Keep submissionIds accessible inside the timer callback via ref
  const submissionIdsRef = useRef(submissionIds);
  useEffect(() => { submissionIdsRef.current = submissionIds; }, [submissionIds]);

  const attemptIdRef = useRef(attemptId);
  useEffect(() => { attemptIdRef.current = attemptId; }, [attemptId]);

  useEffect(() => {
    if (timeRemaining === null || timeRemaining <= 0) return;
    const id = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev === null || prev <= 1) {
          // Auto-submit using refs so we always have fresh values
          const aid = attemptIdRef.current;
          if (aid) {
            submitCodingTest({ attemptId: aid, submissionIds: submissionIdsRef.current })
              .catch(console.error)
              .finally(() => router.push(`/student/coding-tests/${testId}/results`));
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRemaining === null]); // only (re)start when timer goes from null → number

  /* ── Code handlers ──────────────────────────────────── */
  const handleCodeChange = useCallback((val: string) => {
    setCode(val);
    if (currentQId) {
      localStorage.setItem(`test_${testId}_q_${currentQId}_${language}`, val);
    }
  }, [currentQId, language, testId]);

  const handleLanguageChange = useCallback((lang: string) => {
    setLanguage(lang);
    if (currentQId) {
      const saved = localStorage.getItem(`test_${testId}_q_${currentQId}_${lang}`);
      setCode(saved ?? CODE_TEMPLATES[lang] ?? "");
    }
  }, [currentQId, testId]);

  /* ── Run ────────────────────────────────────────────── */
  const handleRun = async () => {
    if (!currentQId) return;
    setRunning(true); setResult(null); setCodeError("");
    try {
      const res = await runCode({ questionId: currentQId, code, language });
      setResult(res);
      setQuestionStatuses((p) => ({ ...p, [currentQId]: p[currentQId] ?? "attempted" }));
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : "Failed to run code");
    } finally {
      setRunning(false);
    }
  };

  /* ── Submit question ────────────────────────────────── */
  const handleSubmitCode = async () => {
    if (!currentQId) return;
    setSubmitting(true); setResult(null); setCodeError("");
    try {
      const res = await submitCode({ questionId: currentQId, code, language });
      setResult(res);
      if (res.submissionId) {
        setSubmissionIds((p) => ({ ...p, [currentQId]: res.submissionId }));
      }
      setQuestionStatuses((p) => ({
        ...p,
        [currentQId]: res.status === "PASSED" ? "solved" : "attempted",
      }));
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : "Failed to submit code");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Final submit test ──────────────────────────────── */
  const handleFinalSubmitClick = () => {
    if (!attemptId) return;
    setShowSubmitDialog(true);
  };

  const handleFinalSubmit = async () => {
    if (!attemptId) return;
    setShowSubmitDialog(false);
    try {
      await submitCodingTest({ attemptId, submissionIds });
      questions.forEach((q: any) =>
        Object.keys(CODE_TEMPLATES).forEach((lang) =>
          localStorage.removeItem(`test_${testId}_q_${q.id}_${lang}`)
        )
      );
      router.push(`/student/coding-tests/${testId}/results`);
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : "Failed to submit test");
    }
  };

  /* ── Status icon ────────────────────────────────────── */
  const statusIcon = (qId: string) => {
    const s = questionStatuses[qId] ?? "unsolved";
    if (s === "solved")   return <CheckCircle className="h-3.5 w-3.5 text-[#3FB950]" />;
    if (s === "attempted") return <AlertCircle className="h-3.5 w-3.5 text-[#D29922]" />;
    return <span className="h-3.5 w-3.5 rounded-full border-2 border-[hsl(var(--border))] inline-block" />;
  };

  /* ── Loading / error states ─────────────────────────── */
  if (starting || testLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#58A6FF] border-t-transparent" />
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {starting ? "Starting test…" : "Loading questions…"}
        </p>
      </div>
    );
  }

  if (startError) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F85149]/10">
          <XCircle className="h-6 w-6 text-[#F85149]" />
        </div>
        <p className="text-sm font-medium text-[hsl(var(--foreground))]">{startError}</p>
        <button className="btn-secondary" onClick={() => router.push("/student/coding-tests")}>
          Back to Tests
        </button>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">No questions found for this test.</p>
        <button className="btn-secondary" onClick={() => router.push("/student/coding-tests")}>
          Back to Tests
        </button>
      </div>
    );
  }

  const isLowTime = timeRemaining !== null && timeRemaining > 0 && timeRemaining < 300;

  /* ── Render ─────────────────────────────────────────── */
  return (
    <div className="max-w-[1400px] mx-auto space-y-4 animate-fade-in">

      {/* ── Top bar ── */}
      <div className="panel px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-[hsl(var(--foreground))]">{testData.title}</h1>
          <p className="text-xs text-[hsl(var(--muted-foreground))]">
            Question {currentIdx + 1} of {questions.length}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Timer */}
          {timeRemaining !== null && timeRemaining > 0 && (
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md border font-mono text-sm font-bold",
              isLowTime
                ? "bg-[#F85149]/10 border-[#F85149]/30 text-[#F85149]"
                : "bg-[hsl(var(--muted))] border-[hsl(var(--border))] text-[hsl(var(--foreground))]"
            )}>
              <Clock className="h-4 w-4" />
              {formatTime(timeRemaining)}
            </div>
          )}

          {/* Final submit */}
          <button
            onClick={handleFinalSubmitClick}
            disabled={!attemptId}
            className="btn-primary px-5 py-2"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* ── Low time warning ── */}
      {isLowTime && (
        <div className="flex items-center gap-2 rounded-md bg-[#F85149]/10 border border-[#F85149]/25 px-4 py-2.5 text-sm text-[#F85149]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Less than 5 minutes remaining — the test will auto-submit when time runs out.
        </div>
      )}

      {/* ── Question navigator ── */}
      <div className="panel px-4 py-3 flex items-center gap-2 flex-wrap">
        {questions.map((q: any, idx: number) => (
          <button
            key={q.id}
            onClick={() => setCurrentIdx(idx)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors",
              idx === currentIdx
                ? "bg-[#58A6FF] border-[#58A6FF] text-white"
                : "bg-[hsl(var(--muted))] border-[hsl(var(--border))] text-[hsl(var(--foreground))] hover:border-[#58A6FF]/50"
            )}
          >
            {idx + 1}
            {statusIcon(q.id)}
          </button>
        ))}
      </div>

      {/* ── Question Description (Full Width) ── */}
      <div className="panel p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
            {currentQuestion.title}
          </h2>
          <DifficultyBadge d={currentQuestion.difficulty} />
        </div>

        <div className="flex items-center gap-4 text-xs text-[hsl(var(--muted-foreground))]">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {currentQuestion.timeLimit}s
          </span>
          <span className="flex items-center gap-1">
            <MemoryStick className="h-3.5 w-3.5" />
            {Math.round(currentQuestion.memoryLimit / 1024)} MB
          </span>
        </div>

        <pre className="code-block whitespace-pre-wrap text-[13px] leading-relaxed">
          {currentQuestion.description}
        </pre>
      </div>

      {/* ── Two Column Grid: Test Cases | Code Editor ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Left — Test cases */}
        <div className="panel p-6 space-y-3">
          <h3 className="text-sm font-semibold text-[hsl(var(--foreground))]">Sample Test Cases</h3>
          {currentQuestion.visibleTestCases?.length > 0 ? (
            <div className="space-y-3">
              {currentQuestion.visibleTestCases.map((tc: any, idx: number) => (
                <div key={idx} className="rounded-md border border-[hsl(var(--border))] overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2 bg-[hsl(var(--muted))] border-b border-[hsl(var(--border))]">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#58A6FF]/15 text-[#58A6FF] text-[11px] font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
                      Example {idx + 1}
                    </span>
                  </div>
                  <div className="p-3 space-y-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">Input</p>
                      <pre className="code-block text-xs py-2">{tc.input || "(empty)"}</pre>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">Expected Output</p>
                      <pre className="code-block text-xs py-2">{tc.expectedOutput}</pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[hsl(var(--muted-foreground))]">No sample test cases available.</p>
          )}
        </div>

        {/* Right — Code editor */}
        <div className="panel p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[hsl(var(--foreground))]">Code Editor</h3>
          <CodeEditor
            code={code}
            language={language}
            onCodeChange={handleCodeChange}
            onLanguageChange={handleLanguageChange}
            height="380px"
          />
          <div className="flex gap-3">
            <button
              onClick={handleRun}
              disabled={running || submitting}
              className="btn-secondary flex-1 justify-center py-2"
            >
              <Play className="h-4 w-4" />
              {running ? "Running…" : "Run Code"}
            </button>
            <button
              onClick={handleSubmitCode}
              disabled={running || submitting}
              className="btn-primary flex-1 justify-center py-2"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting…" : "Submit"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Result Section (Full Width) ── */}
      <div className="panel p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[hsl(var(--foreground))]">Result</h3>

        {codeError && (
          <div className="flex items-start gap-2 rounded-md bg-[#F85149]/10 border border-[#F85149]/20 p-3 text-sm text-[#F85149]">
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            {codeError}
          </div>
        )}

        {result ? (
          <div className="space-y-4">
                {/* Status + stats */}
                <div className="flex items-center justify-between p-3 rounded-md bg-[hsl(var(--muted))] border border-[hsl(var(--border))]">
                  <span className="text-sm font-medium">Execution Result</span>
                  <span className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold",
                    result.status === "PASSED"  ? "badge-passed"  :
                    result.status === "PARTIAL" ? "badge-partial" : "badge-failed"
                  )}>
                    {result.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border border-[#58A6FF]/20 bg-[#58A6FF]/5 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">Score</p>
                    <p className="text-2xl font-bold text-[#58A6FF]">{result.score?.toFixed(1)}%</p>
                  </div>
                  <div className="rounded-md border border-[#3FB950]/20 bg-[#3FB950]/5 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">Test Cases</p>
                    <p className="text-2xl font-bold text-[#3FB950]">{result.passedTestCases}/{result.totalTestCases}</p>
                  </div>
                </div>

                {result.errorMessage && (
                  <div className="rounded-md bg-[#F85149]/8 border border-[#F85149]/20 p-3">
                    <p className="text-xs font-semibold text-[#F85149] mb-1">Error</p>
                    <pre className="text-xs text-[#F85149] font-mono whitespace-pre-wrap">{result.errorMessage}</pre>
                  </div>
                )}

                {result.testCaseResults?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Test Case Details</p>
                    {result.testCaseResults.map((tc: any, idx: number) => (
                      <div key={idx} className={cn(
                        "rounded-md border p-3",
                        tc.passed ? "border-[#3FB950]/30 bg-[#3FB950]/5" : "border-[#F85149]/30 bg-[#F85149]/5"
                      )}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold">
                            Test Case {tc.testCaseNumber}{tc.isHidden && " (Hidden)"}
                          </span>
                          {tc.passed
                            ? <CheckCircle className="h-4 w-4 text-[#3FB950]" />
                            : <XCircle    className="h-4 w-4 text-[#F85149]" />
                          }
                        </div>
                        {!tc.isHidden && (
                          <div className="space-y-1.5 text-xs">
                            {tc.input && tc.input !== "Hidden" && (
                              <div>
                                <p className="text-[hsl(var(--muted-foreground))] mb-0.5">Input:</p>
                                <pre className="code-block py-1.5">{tc.input}</pre>
                              </div>
                            )}
                            {tc.expectedOutput && tc.expectedOutput !== "Hidden" && (
                              <div>
                                <p className="text-[hsl(var(--muted-foreground))] mb-0.5">Expected:</p>
                                <pre className="code-block py-1.5">{tc.expectedOutput}</pre>
                              </div>
                            )}
                            {tc.actualOutput && tc.actualOutput !== "Hidden" && (
                              <div>
                                <p className="text-[hsl(var(--muted-foreground))] mb-0.5">Your Output:</p>
                                <pre className="code-block py-1.5">{tc.actualOutput}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[hsl(var(--muted))] mb-2">
                  <Play className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Run or submit your code to see results.
                </p>
              </div>
            )}
      </div>

      {/* ── Prev / Next navigation ── */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0}
          className="btn-secondary px-4 py-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </button>
        <button
          onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
          disabled={currentIdx === questions.length - 1}
          className="btn-secondary px-4 py-2"
        >
          Next
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Submit Confirmation Dialog */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Test</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit the test? You won't be able to make changes after this.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSubmitDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleFinalSubmit}>
              Submit Test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
