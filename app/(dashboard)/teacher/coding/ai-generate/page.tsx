"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { generateAICodingQuestion, saveCodingQuestion } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Sparkles,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle,
  Clock,
  MemoryStick,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Types ─────────────────────────────────────────────── */
interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  testOrder: number;
}

interface GeneratedQuestion {
  title: string;
  description: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  timeLimit: number;
  memoryLimit: number;
  testCases: TestCase[];
}

/* ── Helpers ────────────────────────────────────────────── */
const DIFFICULTY_STYLES = {
  EASY:   "badge-easy",
  MEDIUM: "badge-medium",
  HARD:   "badge-hard",
} as const;

function DifficultyBadge({ d }: { d: "EASY" | "MEDIUM" | "HARD" }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold", DIFFICULTY_STYLES[d])}>
      {d}
    </span>
  );
}

/* ── Page ───────────────────────────────────────────────── */
export default function AICodingGeneratePage() {
  const router = useRouter();

  /* form state */
  const [topic,            setTopic]            = useState("");
  const [difficulty,       setDifficulty]       = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [visibleTestCases, setVisibleTestCases] = useState(2);
  const [hiddenTestCases,  setHiddenTestCases]  = useState(3);

  /* flow state */
  const [generating, setGenerating] = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [genError,   setGenError]   = useState("");
  const [saveError,  setSaveError]  = useState("");
  const [saved,      setSaved]      = useState(false);

  /* generated question (editable) */
  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);

  /* which test-case rows are expanded */
  const [expandedTc, setExpandedTc] = useState<Set<number>>(new Set());

  /* ── Generate ── */
  const handleGenerate = async () => {
    if (!topic.trim()) { setGenError("Please enter a topic."); return; }
    setGenerating(true);
    setGenError("");
    setSaveError("");
    setSaved(false);
    setQuestion(null);
    try {
      const result = await generateAICodingQuestion({
        topic: topic.trim(),
        difficulty,
        visibleTestCases,
        hiddenTestCases,
      });
      setQuestion(result);
      /* expand visible test cases by default */
      const visibleIdxs = new Set<number>(
        result.testCases
          .map((_: TestCase, i: number) => i)
          .filter((i: number) => !result.testCases[i].isHidden)
      );
      setExpandedTc(visibleIdxs);
    } catch (e) {
      setGenError(e instanceof Error ? e.message : "Generation failed. Try again.");
    } finally {
      setGenerating(false);
    }
  };

  /* ── Save ── */
  const handleSave = async () => {
    if (!question) return;
    setSaving(true);
    setSaveError("");
    try {
      await saveCodingQuestion(question);
      setSaved(true);
      setTimeout(() => router.push("/teacher/coding"), 1200);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save question.");
    } finally {
      setSaving(false);
    }
  };

  /* ── Inline edit helpers ── */
  const updateField = <K extends keyof GeneratedQuestion>(
    key: K,
    value: GeneratedQuestion[K]
  ) => setQuestion((q) => q ? { ...q, [key]: value } : q);

  const updateTestCase = (idx: number, field: keyof TestCase, value: string | boolean) =>
    setQuestion((q) => {
      if (!q) return q;
      const tcs = [...q.testCases];
      tcs[idx] = { ...tcs[idx], [field]: value };
      return { ...q, testCases: tcs };
    });

  const toggleExpand = (idx: number) =>
    setExpandedTc((prev) => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });

  /* ── Render ── */
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/teacher/coding")}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-[hsl(var(--foreground))]">
            AI Coding Question Generator
          </h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">
            Generate a complete coding problem with test cases using AI
          </p>
        </div>
      </div>

      {/* ── Generation Form ── */}
      <div className="panel p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[hsl(var(--foreground))] flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#58A6FF]" />
          Generation Parameters
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Topic */}
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="topic" className="text-sm font-medium">
              Topic <span className="text-[#F85149]">*</span>
            </Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. binary search, dynamic programming, linked list reversal…"
              onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            />
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Difficulty</Label>
            <Select
              value={difficulty}
              onValueChange={(v) => setDifficulty(v as "EASY" | "MEDIUM" | "HARD")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EASY">Easy</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HARD">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Visible test cases */}
          <div className="space-y-1.5">
            <Label htmlFor="visible" className="text-sm font-medium">
              Visible Test Cases
              <span className="ml-1.5 text-[hsl(var(--muted-foreground))] font-normal">(shown to student)</span>
            </Label>
            <Input
              id="visible"
              type="number"
              min={1}
              max={5}
              value={visibleTestCases}
              onChange={(e) => setVisibleTestCases(Number(e.target.value))}
            />
          </div>

          {/* Hidden test cases */}
          <div className="space-y-1.5">
            <Label htmlFor="hidden" className="text-sm font-medium">
              Hidden Test Cases
              <span className="ml-1.5 text-[hsl(var(--muted-foreground))] font-normal">(used for evaluation)</span>
            </Label>
            <Input
              id="hidden"
              type="number"
              min={1}
              max={10}
              value={hiddenTestCases}
              onChange={(e) => setHiddenTestCases(Number(e.target.value))}
            />
          </div>
        </div>

        {genError && (
          <div className="flex items-center gap-2 text-sm text-[#F85149] bg-[#F85149]/8 border border-[#F85149]/20 rounded-md px-3 py-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {genError}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={generating || !topic.trim()}
          className="btn-primary w-full justify-center py-2.5"
        >
          {generating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Generating with AI…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Question
            </>
          )}
        </button>
      </div>

      {/* ── Skeleton while generating ── */}
      {generating && (
        <div className="panel p-6 space-y-4">
          <div className="h-5 w-1/3 skeleton rounded" />
          <div className="h-3 w-full skeleton rounded" />
          <div className="h-3 w-5/6 skeleton rounded" />
          <div className="h-3 w-4/6 skeleton rounded" />
          <div className="mt-4 grid grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-16 skeleton rounded-md" />)}
          </div>
        </div>
      )}

      {/* ── Generated Question Preview & Edit ── */}
      {question && !generating && (
        <div className="space-y-5 animate-fade-in">

          {/* Meta bar */}
          <div className="panel px-5 py-3 flex flex-wrap items-center gap-4">
            <DifficultyBadge d={question.difficulty} />
            <span className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
              <Clock className="h-3.5 w-3.5" />
              Time limit: <strong className="text-[hsl(var(--foreground))]">{question.timeLimit}s</strong>
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]">
              <MemoryStick className="h-3.5 w-3.5" />
              Memory: <strong className="text-[hsl(var(--foreground))]">{Math.round(question.memoryLimit / 1024)} MB</strong>
            </span>
            <span className="ml-auto text-xs text-[hsl(var(--muted-foreground))]">
              {question.testCases.filter((t) => !t.isHidden).length} visible ·{" "}
              {question.testCases.filter((t) => t.isHidden).length} hidden test cases
            </span>
          </div>

          {/* Title */}
          <div className="panel p-6 space-y-3">
            <Label className="text-sm font-semibold">Title</Label>
            <Input
              value={question.title}
              onChange={(e) => updateField("title", e.target.value)}
              className="text-base font-medium"
            />
          </div>

          {/* Description */}
          <div className="panel p-6 space-y-3">
            <Label className="text-sm font-semibold">Problem Description</Label>
            <Textarea
              value={question.description}
              onChange={(e) => updateField("description", e.target.value)}
              rows={14}
              className="font-mono text-sm leading-relaxed resize-y"
            />
          </div>

          {/* Constraints */}
          <div className="panel p-6 space-y-3">
            <Label className="text-sm font-semibold">Constraints</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Difficulty</p>
                <Select
                  value={question.difficulty}
                  onValueChange={(v) => updateField("difficulty", v as "EASY" | "MEDIUM" | "HARD")}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EASY">Easy</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HARD">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Time Limit (s)</p>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={question.timeLimit}
                  onChange={(e) => updateField("timeLimit", Number(e.target.value))}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Memory (KB)</p>
                <Input
                  type="number"
                  min={65536}
                  max={524288}
                  step={1024}
                  value={question.memoryLimit}
                  onChange={(e) => updateField("memoryLimit", Number(e.target.value))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Test Cases */}
          <div className="panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">
                Test Cases
                <span className="ml-2 text-xs font-normal text-[hsl(var(--muted-foreground))]">
                  ({question.testCases.length} total)
                </span>
              </Label>
              <div className="flex items-center gap-3 text-xs text-[hsl(var(--muted-foreground))]">
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-[#3FB950]" />
                  {question.testCases.filter((t) => !t.isHidden).length} visible
                </span>
                <span className="flex items-center gap-1">
                  <EyeOff className="h-3.5 w-3.5 text-[#D29922]" />
                  {question.testCases.filter((t) => t.isHidden).length} hidden
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {question.testCases.map((tc, idx) => {
                const isExpanded = expandedTc.has(idx);
                return (
                  <div
                    key={idx}
                    className={cn(
                      "rounded-md border overflow-hidden transition-colors",
                      tc.isHidden
                        ? "border-[#D29922]/30 bg-[#D29922]/4"
                        : "border-[#3FB950]/30 bg-[#3FB950]/4"
                    )}
                  >
                    {/* Row header */}
                    <button
                      type="button"
                      onClick={() => toggleExpand(idx)}
                      className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-black/5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold",
                          tc.isHidden
                            ? "bg-[#D29922]/20 text-[#D29922]"
                            : "bg-[#3FB950]/20 text-[#3FB950]"
                        )}>
                          {idx + 1}
                        </span>
                        <span className="text-sm font-medium text-[hsl(var(--foreground))]">
                          Test Case {idx + 1}
                        </span>
                        {tc.isHidden ? (
                          <span className="flex items-center gap-1 text-xs text-[#D29922]">
                            <EyeOff className="h-3 w-3" /> Hidden
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-[#3FB950]">
                            <Eye className="h-3 w-3" /> Visible
                          </span>
                        )}
                      </div>
                      {isExpanded
                        ? <ChevronUp className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
                        : <ChevronDown className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
                      }
                    </button>

                    {/* Expanded content */}
                    {isExpanded && (
                      <div className="px-4 pb-4 space-y-3 border-t border-[hsl(var(--border))]">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">
                              Input
                            </p>
                            <Textarea
                              value={tc.input}
                              onChange={(e) => updateTestCase(idx, "input", e.target.value)}
                              rows={4}
                              className="font-mono text-xs resize-none"
                              placeholder="(empty)"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">
                              Expected Output
                            </p>
                            <Textarea
                              value={tc.expectedOutput}
                              onChange={(e) => updateTestCase(idx, "expectedOutput", e.target.value)}
                              rows={4}
                              className="font-mono text-xs resize-none"
                            />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-sm cursor-pointer w-fit">
                          <input
                            type="checkbox"
                            checked={tc.isHidden}
                            onChange={(e) => updateTestCase(idx, "isHidden", e.target.checked)}
                            className="rounded border-[hsl(var(--border))] accent-[#58A6FF]"
                          />
                          <span className="text-[hsl(var(--muted-foreground))]">
                            Hidden (not shown to students)
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save error */}
          {saveError && (
            <div className="flex items-center gap-2 text-sm text-[#F85149] bg-[#F85149]/8 border border-[#F85149]/20 rounded-md px-3 py-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {saveError}
            </div>
          )}

          {/* Action bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleGenerate}
              disabled={generating || saving}
              className="btn-secondary flex-1 justify-center py-2.5"
            >
              <RefreshCw className="h-4 w-4" />
              Regenerate
            </button>
            <button
              onClick={handleSave}
              disabled={saving || saved}
              className={cn(
                "flex-1 justify-center py-2.5 inline-flex items-center gap-2 rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.97]",
                saved
                  ? "bg-[#3FB950] text-white cursor-default"
                  : "btn-primary"
              )}
            >
              {saved ? (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Saved! Redirecting…
                </>
              ) : saving ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Question
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
