"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import {
  fetcher,
  addQuestionToQuiz,
  updateQuestion,
  updateQuiz,
  deleteQuestion,
  downloadQuizPdf,
  downloadQuizExcel,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QuizAssignmentManager } from "@/components/quiz-assignment-manager";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  PlusCircle,
  Pencil,
  Trash2,
  BookOpen,
  Save,
  Trophy,
  FileDown,
  Clock,
  Calendar,
  X,
} from "lucide-react";
import type { QuizResponse, QuestionResponse, QuestionRequest } from "@/lib/types";

const emptyQuestion: QuestionRequest = {
  questionText: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctAnswer: "A",
};

export default function TeacherQuizDetailPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = Array.isArray(params.id) ? params.id[0] : String(params.id);

  const {
    data: quiz,
    isLoading,
    mutate,
  } = useSWR<QuizResponse>(`/api/quizzes/${quizId}`, fetcher);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionRequest>({ ...emptyQuestion });
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  
  // Schedule editing
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [savingSchedule, setSavingSchedule] = useState(false);

  async function handleDownloadPdf(includeAnswers: boolean) {
    setDownloadingPdf(true);
    try {
      await downloadQuizPdf(quizId, includeAnswers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download PDF");
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleDownloadExcel() {
    setDownloadingExcel(true);
    try {
      await downloadQuizExcel(quizId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download Excel");
    } finally {
      setDownloadingExcel(false);
    }
  }

  function startEdit(q: QuestionResponse) {
    setEditingId(q.id);
    setForm({
      questionText: q.questionText,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctAnswer: "A",
    });
    setShowAdd(false);
  }

  function startAdd() {
    setEditingId(null);
    setForm({ ...emptyQuestion });
    setShowAdd(true);
  }

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      if (editingId) {
        await updateQuestion(editingId, form);
      } else {
        await addQuestionToQuiz(quizId, form);
      }
      setEditingId(null);
      setShowAdd(false);
      setForm({ ...emptyQuestion });
      mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteQuestion(deleteId);
      setDeleteId(null);
      mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  function startEditSchedule() {
    setStartTime(quiz?.startTime ? new Date(quiz.startTime).toISOString().slice(0, 16) : "");
    setEndTime(quiz?.endTime ? new Date(quiz.endTime).toISOString().slice(0, 16) : "");
    setEditingSchedule(true);
  }

  async function handleSaveSchedule() {
    setError("");
    
    // Validate
    if (startTime && endTime) {
      const start = new Date(startTime);
      const end = new Date(endTime);
      if (end <= start) {
        setError("End time must be after start time.");
        return;
      }
    }
    if ((startTime && !endTime) || (!startTime && endTime)) {
      setError("Both start time and end time must be provided for scheduled quizzes.");
      return;
    }

    setSavingSchedule(true);
    try {
      // Convert datetime-local format to ISO-8601 with timezone
      const startTimeISO = startTime ? new Date(startTime).toISOString() : undefined;
      const endTimeISO = endTime ? new Date(endTime).toISOString() : undefined;
      
      await updateQuiz(quizId, {
        title: quiz!.title,
        description: quiz!.description,
        durationInMins: quiz!.durationInMins,
        questions: quiz!.questions,
        startTime: startTimeISO,
        endTime: endTimeISO,
      });
      setEditingSchedule(false);
      mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update schedule");
    } finally {
      setSavingSchedule(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">Quiz not found.</p>
        <Button className="mt-4" onClick={() => router.push("/teacher")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const questions = quiz.questions ?? [];
  const isFormOpen = showAdd || editingId !== null;

  return (
    <div className="mx-auto max-w-3xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push("/teacher")}
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Button>

      {/* Quiz header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-secondary shadow-md">
            <BookOpen className="h-5 w-5 text-secondary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {quiz.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {quiz.description || "No description"}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge variant="outline">{questions.length} questions</Badge>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/teacher/quiz/${quizId}/leaderboard`)}
            >
              <Trophy className="mr-2 h-4 w-4" />
              Leaderboard
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadExcel}
              disabled={downloadingExcel}
            >
              <FileDown className="mr-2 h-4 w-4" />
              Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownloadPdf(false)}
              disabled={downloadingPdf || questions.length === 0}
            >
              <FileDown className="mr-2 h-4 w-4" />
              PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownloadPdf(true)}
              disabled={downloadingPdf || questions.length === 0}
            >
              <FileDown className="mr-2 h-4 w-4" />
              Answer Key
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      {/* Student Assignment Manager */}
      <div className="mb-6">
        <QuizAssignmentManager quizId={quizId} />
      </div>

      {/* Schedule Section */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-sm font-bold">Quiz Schedule</h3>
            </div>
            {!editingSchedule && (
              <Button variant="outline" size="sm" onClick={startEditSchedule}>
                <Pencil className="h-4 w-4" />
                {quiz.startTime && quiz.endTime ? "Edit Schedule" : "Add Schedule"}
              </Button>
            )}
          </div>

          {editingSchedule ? (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Set start and end times to make this a scheduled quiz. Students can only attempt during this period.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    id="startTime"
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="endTime">End Time</Label>
                  <Input
                    id="endTime"
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingSchedule(false)}
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveSchedule}
                  disabled={savingSchedule}
                >
                  {savingSchedule ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Schedule
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              {quiz.startTime && quiz.endTime ? (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Start:</span>
                    <span className="text-muted-foreground">
                      {new Date(quiz.startTime).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">End:</span>
                    <span className="text-muted-foreground">
                      {new Date(quiz.endTime).toLocaleString()}
                    </span>
                  </div>
                  {(() => {
                    const now = new Date().getTime();
                    const start = new Date(quiz.startTime).getTime();
                    const end = new Date(quiz.endTime).getTime();
                    let status = "";
                    let statusClass = "";
                    
                    if (now < start) {
                      status = "Upcoming";
                      statusClass = "bg-blue-100 text-blue-700 border-blue-200";
                    } else if (now > end) {
                      status = "Expired";
                      statusClass = "bg-gray-100 text-gray-700 border-gray-200";
                    } else {
                      status = "Active";
                      statusClass = "bg-green-100 text-green-700 border-green-200";
                    }
                    
                    return (
                      <Badge className={statusClass}>
                        {status}
                      </Badge>
                    );
                  })()}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No schedule set. This quiz is always available.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/edit form */}
      {isFormOpen && (
        <Card accent="primary" className="mb-6 animate-fade-in-up">
          <CardContent className="p-5">
            <h3 className="mb-4 text-sm font-bold text-primary">
              {editingId ? "Edit Question" : "Add New Question"}
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label>Question Text</Label>
                <Textarea
                  value={form.questionText}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, questionText: e.target.value }))
                  }
                  rows={2}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["A", "B", "C", "D"] as const).map((key) => (
                  <div key={key} className="flex flex-col gap-2">
                    <Label>Option {key}</Label>
                    <Input
                      value={form[`option${key}` as keyof QuestionRequest] as string}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          [`option${key}`]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label>Correct Answer</Label>
                <Select
                  value={form.correctAnswer}
                  onValueChange={(val) =>
                    setForm((f) => ({
                      ...f,
                      correctAnswer: val as "A" | "B" | "C" | "D",
                    }))
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Option A</SelectItem>
                    <SelectItem value="B">Option B</SelectItem>
                    <SelectItem value="C">Option C</SelectItem>
                    <SelectItem value="D">Option D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAdd(false);
                    setEditingId(null);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      {editingId ? "Update" : "Add Question"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Questions list */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">Questions</h2>
        {!isFormOpen && (
          <Button variant="outline" size="sm" onClick={startAdd}>
            <PlusCircle className="h-4 w-4" />
            Add Question
          </Button>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No questions yet. Add your first question above.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {questions.map((q, i) => (
            <Card key={q.id} className="animate-fade-in-up">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase text-muted-foreground">
                      Q{i + 1}
                    </p>
                    <p className="mt-1 font-semibold">{q.questionText}</p>
                    <div className="mt-3 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                      <span>A: {q.optionA}</span>
                      <span>B: {q.optionB}</span>
                      <span>C: {q.optionC}</span>
                      <span>D: {q.optionD}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => startEdit(q)}
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit question</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteId(q.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete question</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Question</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this question? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
