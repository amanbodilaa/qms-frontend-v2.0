"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, runCode, submitCode } from "@/lib/api";
import { CodeEditor } from "@/components/coding/code-editor";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Play, Send, CheckCircle, XCircle, Trophy,
  Clock, ArrowLeft, RotateCcw, AlertCircle, MemoryStick,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CODE_TEMPLATES: Record<string, string> = {
  java: `public class Solution {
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

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const cls =
    difficulty === "EASY"   ? "badge-easy"   :
    difficulty === "MEDIUM" ? "badge-medium" :
    difficulty === "HARD"   ? "badge-hard"   :
    "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]";
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold", cls)}>
      {difficulty}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "PASSED"  ? "badge-passed"  :
    status === "PARTIAL" ? "badge-partial" :
    "badge-failed";
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold", cls)}>
      {status}
    </span>
  );
}

export default function CodingProblemPage() {
  const params    = useParams();
  const router    = useRouter();
  const questionId = String(params.id);

  const { data: question, isLoading } = useSWR<any>(`/api/coding-questions/${questionId}`, fetcher);
  const { data: bestSubmission }      = useSWR<any>(`/api/coding-questions/${questionId}/my-best-submission`, fetcher);

  const [code, setCode]         = useState(CODE_TEMPLATES.java);
  const [language, setLanguage] = useState("java");
  const [running, setRunning]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult]     = useState<any>(null);
  const [error, setError]       = useState("");
  const [showResetDialog, setShowResetDialog] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(`code_${questionId}_${language}`);
    setCode(saved ?? CODE_TEMPLATES[language] ?? "");
  }, [questionId, language]);

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    const saved = localStorage.getItem(`code_${questionId}_${lang}`);
    setCode(saved ?? CODE_TEMPLATES[lang] ?? "");
  };

  const handleCodeChange = (val: string) => {
    setCode(val);
    localStorage.setItem(`code_${questionId}_${language}`, val);
  };

  const handleResetClick = () => {
    setShowResetDialog(true);
  };

  const handleResetConfirm = () => {
    setCode(CODE_TEMPLATES[language] ?? "");
    localStorage.removeItem(`code_${questionId}_${language}`);
    setShowResetDialog(false);
  };

  const handleRun = async () => {
    setRunning(true); setResult(null); setError("");
    try { setResult(await runCode({ questionId, code, language })); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to run code"); }
    finally { setRunning(false); }
  };

  const handleSubmit = async () => {
    setSubmitting(true); setResult(null); setError("");
    try { setResult(await submitCode({ questionId, code, language })); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to submit"); }
    finally { setSubmitting(false); }
  };

  /* ── Loading / not found ── */
  if (isLoading) return (
    <div className="flex h-[50vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#58A6FF] border-t-transparent" />
    </div>
  );

  if (!question) return (
    <div className="py-20 text-center">
      <p className="text-sm text-[hsl(var(--muted-foreground))] mb-4">Question not found.</p>
      <button className="btn-secondary" onClick={() => router.push("/coding")}>
        Back to Problems
      </button>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto space-y-5 animate-fade-in">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[hsl(var(--border))]">
        <button
          onClick={() => router.push("/coding")}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <h1 className="text-xl font-semibold text-[hsl(var(--foreground))]">
          {question.title}
        </h1>

        <DifficultyBadge difficulty={question.difficulty} />

        {bestSubmission && (
          <span className="flex items-center gap-1.5 text-xs text-[#D29922] bg-[#D29922]/10 border border-[#D29922]/25 px-2.5 py-0.5 rounded">
            <Trophy className="h-3.5 w-3.5" />
            Best: {bestSubmission.score?.toFixed(1)}%
          </span>
        )}
      </div>

      {/* ── Row 1: Description (full width) ── */}
      <section className="panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[hsl(var(--foreground))]">Description</h2>
          <div className="flex items-center gap-3 text-xs text-[hsl(var(--muted-foreground))]">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {question.timeLimit}s
            </span>
            <span className="flex items-center gap-1">
              <MemoryStick className="h-3.5 w-3.5" />
              {Math.round(question.memoryLimit / 1024)} MB
            </span>
          </div>
        </div>
        <pre className="code-block whitespace-pre-wrap leading-relaxed text-[13px]">
          {question.description}
        </pre>
      </section>

      {/* ── Row 2: Test Cases | Code Editor (equal height) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">

        {/* Test Cases */}
        <section className="panel p-6 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-[hsl(var(--foreground))]">Test Cases</h2>

          {question.visibleTestCases?.length > 0 ? (
            <div className="space-y-4">
              {question.visibleTestCases.map((tc: any, idx: number) => (
                <div key={idx} className="rounded-md border border-[hsl(var(--border))] overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2 bg-[hsl(var(--muted))] border-b border-[hsl(var(--border))]">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#58A6FF]/15 text-[#58A6FF] text-[11px] font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
                      Example {idx + 1}
                    </span>
                  </div>
                  <div className="p-4 space-y-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1.5">
                        Input
                      </p>
                      <pre className="code-block text-xs py-2.5">
                        {tc.input || "(empty)"}
                      </pre>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1.5">
                        Expected Output
                      </p>
                      <pre className="code-block text-xs py-2.5">
                        {tc.expectedOutput}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}

              {question.totalTestCases > question.visibleTestCases.length && (
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] bg-[hsl(var(--muted))] px-3 py-2 rounded-md">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  +{question.totalTestCases - question.visibleTestCases.length} hidden test case(s)
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              No sample test cases available.
            </p>
          )}
        </section>

        {/* Code Editor */}
        <section className="panel p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))]">Code Editor</h2>
            <button
              onClick={handleResetClick}
              className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <CodeEditor
            code={code}
            language={language}
            onCodeChange={handleCodeChange}
            onLanguageChange={handleLanguageChange}
            height="420px"
          />

          <div className="flex gap-3 pt-1">
            <button
              onClick={handleRun}
              disabled={running || submitting}
              className="btn-secondary flex-1 justify-center"
            >
              <Play className="h-4 w-4" />
              {running ? "Running…" : "Run Code"}
            </button>
            <button
              onClick={handleSubmit}
              disabled={running || submitting}
              className="btn-primary flex-1 justify-center"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting…" : "Submit"}
            </button>
          </div>
        </section>
      </div>

      {/* ── Row 3: Result (full width) ── */}
      <section className="panel p-6">
        <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] mb-4">Result</h2>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-md bg-[#F85149]/10 border border-[#F85149]/25 p-4 mb-4">
            <XCircle className="h-4 w-4 text-[#F85149] shrink-0 mt-0.5" />
            <p className="text-sm text-[#F85149]">{error}</p>
          </div>
        )}

        {result ? (
          <div className="space-y-5">
            {/* Status bar */}
            <div className="flex items-center justify-between p-4 rounded-md bg-[hsl(var(--muted))] border border-[hsl(var(--border))]">
              <span className="text-sm font-medium text-[hsl(var(--foreground))]">
                Execution Result
              </span>
              <StatusBadge status={result.status} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-md border border-[#58A6FF]/20 bg-[#58A6FF]/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">
                  Score
                </p>
                <p className="text-3xl font-bold text-[#58A6FF]">
                  {result.score?.toFixed(1)}%
                </p>
              </div>
              <div className="rounded-md border border-[#3FB950]/20 bg-[#3FB950]/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">
                  Test Cases
                </p>
                <p className="text-3xl font-bold text-[#3FB950]">
                  {result.passedTestCases}/{result.totalTestCases}
                </p>
              </div>
              {result.maxExecutionTime != null && (
                <div className="rounded-md border border-[#D29922]/20 bg-[#D29922]/5 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-1">
                    Runtime
                  </p>
                  <p className="text-3xl font-bold text-[#D29922]">
                    {result.maxExecutionTime.toFixed(0)}
                    <span className="text-base font-normal ml-1">ms</span>
                  </p>
                </div>
              )}
            </div>

            {/* Compiler error */}
            {result.errorMessage && (
              <div className="rounded-md bg-[#F85149]/8 border border-[#F85149]/20 p-4">
                <p className="text-xs font-semibold text-[#F85149] mb-2">Compiler / Runtime Error</p>
                <pre className="text-xs text-[#F85149] font-mono whitespace-pre-wrap leading-relaxed">
                  {result.errorMessage}
                </pre>
              </div>
            )}

            {/* Test case details */}
            {result.testCaseResults?.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))] mb-3">
                  Test Case Details
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.testCaseResults.map((tc: any, idx: number) => (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-md border p-4",
                        tc.passed
                          ? "border-[#3FB950]/30 bg-[#3FB950]/5"
                          : "border-[#F85149]/30 bg-[#F85149]/5"
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-[hsl(var(--foreground))]">
                          Test Case {tc.testCaseNumber}
                          {tc.isHidden && (
                            <span className="ml-1.5 text-[hsl(var(--muted-foreground))]">(Hidden)</span>
                          )}
                        </span>
                        {tc.passed
                          ? <CheckCircle className="h-4 w-4 text-[#3FB950]" />
                          : <XCircle    className="h-4 w-4 text-[#F85149]" />
                        }
                      </div>

                      {!tc.isHidden && (
                        <div className="space-y-2 text-xs">
                          {tc.input && tc.input !== "Hidden" && (
                            <div>
                              <p className="text-[hsl(var(--muted-foreground))] mb-1">Input:</p>
                              <pre className="code-block py-2">{tc.input}</pre>
                            </div>
                          )}
                          {tc.expectedOutput && tc.expectedOutput !== "Hidden" && (
                            <div>
                              <p className="text-[hsl(var(--muted-foreground))] mb-1">Expected:</p>
                              <pre className="code-block py-2">{tc.expectedOutput}</pre>
                            </div>
                          )}
                          {tc.actualOutput && tc.actualOutput !== "Hidden" && (
                            <div>
                              <p className="text-[hsl(var(--muted-foreground))] mb-1">Your Output:</p>
                              <pre className="code-block py-2">{tc.actualOutput}</pre>
                            </div>
                          )}
                          {tc.errorMessage && (
                            <pre className="text-[#F85149] font-mono bg-[#F85149]/8 p-2 rounded">
                              {tc.errorMessage}
                            </pre>
                          )}
                          {tc.executionTime != null && (
                            <p className="text-[hsl(var(--muted-foreground))]">
                              Runtime: {tc.executionTime.toFixed(2)} ms
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[hsl(var(--muted))] mb-3">
              <Play className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
            </div>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Run or submit your code to see results here.
            </p>
          </div>
        )}
      </section>
      
      {/* Reset Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Code</DialogTitle>
            <DialogDescription>
              Are you sure you want to reset your code to the template? All your changes will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleResetConfirm}>
              Reset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
