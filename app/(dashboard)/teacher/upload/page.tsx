"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
    previewExcelUpload,
    confirmExcelUpload,
} from "@/lib/api";
import type { ExcelQuizPreviewResponse } from "@/lib/types";
import { StudentSelector } from "@/components/student-selector";
import {
    Upload,
    FileSpreadsheet,
    CheckCircle,
    XCircle,
    ArrowLeft,
    ArrowRight,
    Loader2,
    HelpCircle,
    Clock,
    Pencil,
    Trash2,
    AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stage = "upload" | "preview" | "done";

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

export default function ExcelUploadPage() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [stage, setStage] = useState<Stage>("upload");
    const [dragging, setDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState("");
    const [preview, setPreview] = useState<ExcelQuizPreviewResponse | null>(null);
    const [createdQuizId, setCreatedQuizId] = useState<string | null>(null);
    const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

    // Editing state inside preview
    const [editingIdx, setEditingIdx] = useState<number | null>(null);

    /* ── File selection ──────────────────────────────────────────────────── */
    const handleFile = (f: File) => {
        if (!f.name.endsWith(".xlsx")) {
            setError("Only .xlsx files are supported.");
            return;
        }
        setError("");
        setFile(f);
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files[0];
        if (f) handleFile(f);
    }, []);

    /* ── Step 1: Upload & Preview ────────────────────────────────────────── */
    const handlePreview = async () => {
        if (!file) return;
        setUploading(true);
        setError("");
        try {
            const data = await previewExcelUpload(file);
            setPreview(data);
            setStage("preview");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Preview failed. Check file format.");
        } finally {
            setUploading(false);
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

    /* ── Inline question editor helpers ─────────────────────────────────── */
    const updateQuestion = (idx: number, key: string, value: string) => {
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
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border-4 border-green-100 bg-green-50">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-foreground">Quiz Created!</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                    Your quiz has been created from the Excel file.
                </p>
                <div className="mt-8 flex justify-center gap-3">
                    <button
                        onClick={() => router.push("/teacher")}
                        className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                    >
                        Back to Dashboard
                    </button>
                    {createdQuizId && (
                        <button
                            onClick={() => router.push(`/teacher/quiz/${createdQuizId}`)}
                            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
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
                        onClick={() => { setStage("upload"); setEditingIdx(null); }}
                        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Re-upload
                    </button>
                    <span className="text-muted-foreground/40">/</span>
                    <h1 className="text-lg font-bold text-foreground">Preview &amp; Confirm</h1>
                </div>

                {/* Quiz meta card */}
                <div className="rounded-xl border border-border bg-white p-5 shadow-card">
                    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quiz Details</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground">Title</label>
                            <input
                                type="text"
                                value={preview.title}
                                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                                className="mt-1 w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm font-semibold focus:border-indigo-400 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground">Duration (mins)</label>
                            <input
                                type="number"
                                min={1}
                                value={preview.durationInMins ?? ""}
                                onChange={(e) => setPreview({ ...preview, durationInMins: Number(e.target.value) || undefined })}
                                className="mt-1 w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                                placeholder="Optional"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="text-xs font-semibold text-muted-foreground">Description</label>
                            <textarea
                                value={preview.description ?? ""}
                                onChange={(e) => setPreview({ ...preview, description: e.target.value })}
                                rows={2}
                                className="mt-1 w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm resize-none focus:border-indigo-400 focus:outline-none"
                                placeholder="Optional"
                            />
                        </div>
                    </div>

                    {/* Meta pills */}
                    <div className="mt-4 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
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
                                        "rounded-xl border bg-white p-4 shadow-card transition-all",
                                        isEditing ? "border-indigo-300" : "border-border cursor-pointer hover:border-indigo-200"
                                    )}
                                    onClick={() => !isEditing && setEditingIdx(idx)}
                                >
                                    {/* Collapsed row */}
                                    {!isEditing ? (
                                        <div className="flex items-start gap-3">
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-xs font-bold text-indigo-600">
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
                                                    className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); removeQuestion(idx); }}
                                                    className="rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        /* Expanded editor */
                                        <div className="flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                                    Question {idx + 1}
                                                </span>
                                                <button
                                                    onClick={() => setEditingIdx(null)}
                                                    className="text-xs font-semibold text-indigo-600 hover:underline"
                                                >
                                                    Done
                                                </button>
                                            </div>
                                            <textarea
                                                value={q.questionText}
                                                onChange={(e) => updateQuestion(idx, "questionText", e.target.value)}
                                                rows={2}
                                                className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm resize-none focus:border-indigo-400 focus:outline-none"
                                                placeholder="Question text"
                                            />
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                {OPTION_KEYS.map((key) => (
                                                    <div key={key} className="flex items-center gap-2">
                                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                                                            {key}
                                                        </span>
                                                        <input
                                                            type="text"
                                                            value={q[`option${key}` as keyof typeof q] as string}
                                                            onChange={(e) => updateQuestion(idx, `option${key}`, e.target.value)}
                                                            className="flex-1 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm focus:border-indigo-400 focus:outline-none"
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
                                                                onClick={() => updateQuestion(idx, "correctAnswer", key)}
                                                                className={cn(
                                                                    "flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors",
                                                                    q.correctAnswer === key
                                                                        ? "bg-green-600 text-white"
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
                                                        className="w-full rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-sm focus:border-indigo-400 focus:outline-none"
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
                                                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-300"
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
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {error}
                    </div>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-3 pb-8">
                    <button
                        onClick={() => setStage("upload")}
                        className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={confirming || preview.questions.length === 0}
                        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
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

    /* ── UPLOAD view (Step 1) ────────────────────────────────────────────── */
    return (
        <div className="mx-auto max-w-2xl space-y-6">
            {/* Page header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Import Quiz from Excel</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                    Upload an <code className="rounded bg-muted px-1 py-0.5 text-xs">.xlsx</code> file in the required format. Preview and edit before creating.
                </p>
            </div>

            {/* Drop zone */}
            <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                    "group flex cursor-pointer flex-col items-center gap-4 rounded-2xl border-2 border-dashed px-8 py-16 transition-all",
                    dragging ? "border-indigo-400 bg-indigo-50" : "border-border bg-white hover:border-indigo-300 hover:bg-indigo-50/40",
                    file ? "border-green-400 bg-green-50/40" : ""
                )}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
                {file ? (
                    <>
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-green-100">
                            <FileSpreadsheet className="h-7 w-7 text-green-600" />
                        </div>
                        <div className="text-center">
                            <p className="font-semibold text-foreground">{file.name}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {(file.size / 1024).toFixed(1)} KB · Click to change
                            </p>
                        </div>
                    </>
                ) : (
                    <>
                        <div className={cn(
                            "flex h-14 w-14 items-center justify-center rounded-xl transition-colors",
                            dragging ? "bg-indigo-100" : "bg-muted group-hover:bg-indigo-100"
                        )}>
                            <Upload className={cn("h-7 w-7 transition-colors", dragging ? "text-indigo-600" : "text-muted-foreground group-hover:text-indigo-600")} />
                        </div>
                        <div className="text-center">
                            <p className="font-semibold text-foreground">
                                {dragging ? "Drop your file here" : "Drag & drop or click to upload"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">Only .xlsx files are supported</p>
                        </div>
                    </>
                )}
            </div>

            {/* Error */}
            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <XCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            {/* Format guide */}
            <div className="rounded-xl border border-border bg-white p-5 shadow-card">
                <h2 className="mb-3 text-sm font-semibold text-foreground">Expected Excel Format</h2>
                <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-xs">
                        <thead className="bg-muted/60 text-muted-foreground">
                            <tr>
                                <th className="px-3 py-2 text-left font-semibold">Row</th>
                                <th className="px-3 py-2 text-left font-semibold">Column A</th>
                                <th className="px-3 py-2 text-left font-semibold">Column B</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-foreground">
                            {[
                                ["1", "Title", "My Quiz Name"],
                                ["2", "Description", "A short description"],
                                ["3", "Duration (mins)", "30"],
                                ["4", "(empty)", "—"],
                                ["5", "Question", "Option A | Option B | Option C | Option D | Correct"],
                                ["6+", "What is 2+2?", "3 | 4 | 5 | 6 | B"],
                            ].map(([row, a, b]) => (
                                <tr key={row} className={row === "5" ? "bg-indigo-50/50 font-semibold" : ""}>
                                    <td className="px-3 py-2 font-mono text-muted-foreground">{row}</td>
                                    <td className="px-3 py-2">{a}</td>
                                    <td className="px-3 py-2 text-muted-foreground">{b}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    The correct answer column must contain <strong>A</strong>, <strong>B</strong>, <strong>C</strong>, or <strong>D</strong>.
                </p>
            </div>

            {/* Action */}
            <div className="flex justify-end gap-3">
                <button
                    onClick={() => router.push("/teacher")}
                    className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={handlePreview}
                    disabled={!file || uploading}
                    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                    {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <ArrowRight className="h-4 w-4" />
                    )}
                    Preview Quiz
                </button>
            </div>
        </div>
    );
}
