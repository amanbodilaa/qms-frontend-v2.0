"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    generateAIQuiz,
    confirmExcelUpload,
} from "@/lib/api";
import type { ExcelQuizPreviewResponse } from "@/lib/types";
import { StudentSelector } from "@/components/student-selector";
import {
    Sparkles,
    CheckCircle,
    ArrowLeft,
    Loader2,
    HelpCircle,
    Clock,
    Pencil,
    Trash2,
    AlertTriangle,
    Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stage = "generate" | "preview" | "done";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

export default function AIGeneratePage() {
    const router = useRouter();

    const [stage, setStage] = useState<Stage>("generate");
    const [topic, setTopic] = useState("");
    const [numberOfQuestions, setNumberOfQuestions] = useState<number | "">(5);

    const [generating, setGenerating] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState("");
    const [preview, setPreview] = useState<ExcelQuizPreviewResponse | null>(null);
    const [createdQuizId, setCreatedQuizId] = useState<string | null>(null);
    const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
    const [editingIdx, setEditingIdx] = useState<number | null>(null);

    /* ── Step 1: Generate & Preview ─────────────────────────────────────── */
    const handleGenerate = async () => {
        if (!topic.trim()) { setError("Please enter a topic."); return; }
        const numQ = typeof numberOfQuestions === "number" ? numberOfQuestions : 5;
        if (numQ < 1 || numQ > 50) { setError("Number of questions must be between 1 and 50."); return; }

        setGenerating(true);
        setError("");
        try {
            const data = await generateAIQuiz({ topic: topic.trim(), numberOfQuestions: numQ });
            setPreview(data);
            setStage("preview");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Generation failed. Please try again.");
        } finally {
            setGenerating(false);
        }
    };

    /* ── Step 2: Confirm & Create ────────────────────────────────────────── */
    const handleConfirm = async () => {
        if (!preview) return;
        setConfirming(true);
        setError("");
        try {
            const requestData = {
                ...preview,
                assignedStudentIds: selectedStudentIds.length > 0 ? selectedStudentIds : undefined
            };
            const quiz = await confirmExcelUpload(requestData);
            setCreatedQuizId(quiz.id);
            setStage("done");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create quiz.");
        } finally {
            setConfirming(false);
        }
    };

    /* ── Inline question editor helpers ──────────────────────────────────── */
    const updateQuestion = (idx: number, key: keyof ExcelQuizPreviewResponse["questions"][0], value: string) => {
        if (!preview) return;
        const updated = [...preview.questions];
        updated[idx] = { ...updated[idx], [key]: value };
        setPreview({ ...preview, questions: updated });
    };

    const removeQuestion = (idx: number) => {
        if (!preview) return;
        const updated = preview.questions.filter((_, i) => i !== idx);
        setPreview({ ...preview, questions: updated, totalQuestions: updated.length });
        if (editingIdx === idx) setEditingIdx(null);
    };

    /* ── DONE view ───────────────────────────────────────────────────────── */
    if (stage === "done") {
        return (
            <div className="mx-auto max-w-md py-16 text-center animate-slide-up">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-lg">
                    <CheckCircle className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Quiz Created!</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                    Your AI-generated quiz is now available on QuizNova.
                </p>
                <div className="mt-8 flex justify-center gap-3">
                    <button
                        onClick={() => router.push("/teacher")}
                        className="rounded-xl border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                    >
                        Back to Dashboard
                    </button>
                    {createdQuizId && (
                        <button
                            onClick={() => router.push(`/teacher/quiz/${createdQuizId}`)}
                            className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors"
                        >
                            View Quiz
                        </button>
                    )}
                </div>
            </div>
        );
    }

    /* ── PREVIEW view ────────────────────────────────────────────────────── */
    if (stage === "preview" && preview) {
        return (
            <div className="mx-auto max-w-3xl space-y-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => { setStage("generate"); setEditingIdx(null); }}
                        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Re-generate
                    </button>
                    <span className="text-muted-foreground/40">/</span>
                    <h1 className="text-lg font-bold text-foreground">Preview & Confirm</h1>
                </div>

                {/* Quiz meta card */}
                <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quiz Details</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground">Title</label>
                            <input
                                type="text"
                                value={preview.title}
                                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                                className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm font-semibold focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-300"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground">Duration (mins)</label>
                            <input
                                type="number"
                                min={1}
                                value={preview.durationInMins ?? ""}
                                onChange={(e) => setPreview({ ...preview, durationInMins: Number(e.target.value) || undefined })}
                                className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-300"
                                placeholder="Optional"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="text-xs font-semibold text-muted-foreground">Description</label>
                            <textarea
                                value={preview.description ?? ""}
                                onChange={(e) => setPreview({ ...preview, description: e.target.value })}
                                rows={2}
                                className="mt-1 w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm resize-none focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-300"
                                placeholder="Optional"
                            />
                        </div>
                    </div>

                    {/* Meta pills */}
                    <div className="mt-4 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                            <HelpCircle className="h-3 w-3" />
                            {preview.questions.length} Questions
                        </span>
                        {preview.durationInMins && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                <Clock className="h-3 w-3" />
                                {preview.durationInMins} min
                            </span>
                        )}
                    </div>
                </div>

                {/* Questions */}
                <div>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-foreground">
                            Questions <span className="ml-1 text-muted-foreground">({preview.questions.length})</span>
                        </h2>
                        <p className="text-xs text-muted-foreground">Click a question to edit</p>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        {preview.questions.map((q, idx) => {
                            const isEditing = editingIdx === idx;
                            return (
                                <div
                                    key={idx}
                                    className={cn(
                                        "rounded-2xl border bg-white p-4 shadow-card transition-all",
                                        isEditing ? "border-violet-300 ring-1 ring-violet-200" : "border-border cursor-pointer hover:border-violet-200"
                                    )}
                                    onClick={() => !isEditing && setEditingIdx(idx)}
                                >
                                    {/* Collapsed row */}
                                    {!isEditing ? (
                                        <div className="flex items-start gap-3">
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-xs font-bold text-violet-600">
                                                {idx + 1}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-foreground truncate">{q.questionText}</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Answer: <span className="font-semibold text-green-600">{q.correctAnswer}</span>
                                                    {" · "}{q[`option${q.correctAnswer}` as keyof typeof q]}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setEditingIdx(idx); }}
                                                    className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); removeQuestion(idx); }}
                                                    className="rounded-lg p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Expanded editor */
                                        <div className="flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
                                                    Question {idx + 1}
                                                </span>
                                                <button
                                                    onClick={() => setEditingIdx(null)}
                                                    className="text-xs font-semibold text-violet-600 hover:text-violet-700 hover:underline"
                                                >
                                                    Done
                                                </button>
                                            </div>
                                            <textarea
                                                value={q.questionText}
                                                onChange={(e) => updateQuestion(idx, "questionText", e.target.value)}
                                                rows={2}
                                                className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm resize-none focus:border-violet-400 focus:outline-none focus:ring-1 focus:ring-violet-300"
                                                placeholder="Question text"
                                            />
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                {OPTION_KEYS.map((key) => (
                                                    <div key={key} className="flex items-center gap-2">
                                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">
                                                            {key}
                                                        </span>
                                                        <input
                                                            type="text"
                                                            value={q[`option${key}` as keyof typeof q] as string}
                                                            onChange={(e) => updateQuestion(idx, `option${key}`, e.target.value)}
                                                            className="flex-1 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5 text-sm focus:border-violet-400 focus:outline-none"
                                                            placeholder={`Option ${key}`}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                            
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div>
                                                    <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Correct Answer (Single)</label>
                                                    <div className="flex items-center gap-1.5">
                                                        {OPTION_KEYS.map((key) => (
                                                            <button
                                                                key={key}
                                                                onClick={() => updateQuestion(idx, "correctAnswer", key as typeof OPTION_KEYS[number])}
                                                                className={cn(
                                                                    "flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors",
                                                                    q.correctAnswer === key
                                                                        ? "bg-green-600 text-white shadow-sm"
                                                                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                )}
                                                            >
                                                                {key}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                <div>
                                                    <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Marks</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={q.mark || 1}
                                                        onChange={(e) => {
                                                            const updated = [...preview.questions];
                                                            updated[idx] = { ...updated[idx], mark: parseInt(e.target.value) || 1 };
                                                            setPreview({ ...preview, questions: updated });
                                                        }}
                                                        className="w-full rounded-xl border border-border bg-muted/40 px-2.5 py-1.5 text-sm focus:border-violet-400 focus:outline-none"
                                                    />
                                                </div>
                                            </div>
                                            
                                            <div>
                                                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Multiple Correct Answers (Optional)</label>
                                                <div className="flex flex-wrap gap-2">
                                                    {OPTION_KEYS.map((key) => (
                                                        <label key={key} className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 cursor-pointer hover:bg-muted">
                                                            <input
                                                                type="checkbox"
                                                                checked={q.correctAnswers?.includes(key) || false}
                                                                onChange={(e) => {
                                                                    const updated = [...preview.questions];
                                                                    const current = updated[idx].correctAnswers || [];
                                                                    updated[idx] = {
                                                                        ...updated[idx],
                                                                        correctAnswers: e.target.checked
                                                                            ? [...current, key]
                                                                            : current.filter(a => a !== key)
                                                                    };
                                                                    setPreview({ ...preview, questions: updated });
                                                                }}
                                                                className="h-4 w-4 rounded border-gray-300 text-violet-600 focus:ring-2 focus:ring-violet-300"
                                                            />
                                                            <span className="text-xs font-medium">{key}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                                <p className="mt-1.5 text-xs text-muted-foreground">
                                                    Check multiple if question has more than one correct answer
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Student Assignment */}
                <StudentSelector
                    selectedStudentIds={selectedStudentIds}
                    onSelectionChange={setSelectedStudentIds}
                />

                {/* Error */}
                {error && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-3 pb-8">
                    <button
                        onClick={() => setStage("generate")}
                        className="rounded-xl border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={confirming || preview.questions.length === 0}
                        className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 hover:shadow-md disabled:opacity-60 transition-all active:scale-[0.98]"
                    >
                        {confirming ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <CheckCircle className="h-4 w-4" />
                        )}
                        Create Quiz
                    </button>
                </div>
            </div>
        );
    }

    /* ── GENERATE view (Step 1) ──────────────────────────────────────────── */
    return (
        <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Generate Quiz with AI</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                    Simply provide a topic and QuizNova will generate the questions and answers for you.
                </p>
            </div>

            {/* Input Form */}
            <div className="rounded-2xl border border-border bg-white/60 px-6 py-8 shadow-card backdrop-blur-sm">
                <div className="flex justify-center mb-6">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-lg ring-4 ring-violet-100">
                        <Sparkles className="h-8 w-8 text-white" />
                    </div>
                </div>
                {/* Nova badge */}
                <div className="flex justify-center mb-6">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                        <Zap className="h-3 w-3" />
                        Powered by QuizNova AI
                    </span>
                </div>

                <div className="space-y-5 max-w-md mx-auto">
                    <div>
                        <label className="text-sm font-bold text-foreground inline-block mb-1.5" htmlFor="topic">Topic</label>
                        <input
                            id="topic"
                            type="text"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            placeholder="e.g. Next.js App Router, World History"
                            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm shadow-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200 transition-all"
                        />
                        <p className="mt-1.5 text-xs text-muted-foreground">Be as specific as you like for better results.</p>
                    </div>

                    <div>
                        <label className="text-sm font-bold text-foreground inline-block mb-1.5" htmlFor="numQuestions">Number of Questions</label>
                        <input
                            id="numQuestions"
                            type="number"
                            min={1}
                            max={50}
                            value={numberOfQuestions}
                            onChange={(e) => setNumberOfQuestions(e.target.value ? Number(e.target.value) : "")}
                            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm shadow-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200 transition-all"
                        />
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            {error}
                        </div>
                    )}
                </div>
            </div>

            {/* Action */}
            <div className="flex justify-end gap-3 pt-2">
                <button
                    onClick={() => router.push("/teacher")}
                    className="rounded-xl border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={handleGenerate}
                    disabled={!topic.trim() || generating}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 hover:shadow-md disabled:opacity-50 transition-all active:scale-[0.98]"
                >
                    {generating ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating...
                        </>
                    ) : (
                        <>
                            <Sparkles className="h-4 w-4" />
                            Generate Quiz
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
