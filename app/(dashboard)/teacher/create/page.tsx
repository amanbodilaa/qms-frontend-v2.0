"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createQuiz } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StudentSelector } from "@/components/student-selector";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  PlusCircle,
  Trash2,
  CheckCircle,
  BookOpen,
  Clock,
  Sparkles,
  FileSpreadsheet,
} from "lucide-react";
import type { QuestionRequest } from "@/lib/types";

const emptyQuestion: QuestionRequest = {
  questionText: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctAnswer: "A",
  mark: 1,
};

export default function CreateQuizPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationInMins, setDurationInMins] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [questions, setQuestions] = useState<QuestionRequest[]>([
    { ...emptyQuestion },
  ]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function addQuestion() {
    setQuestions((prev) => [...prev, { ...emptyQuestion }]);
  }

  function removeQuestion(index: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  }

  function updateQuestion(index: number, field: keyof QuestionRequest, value: string | number | string[]) {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Quiz title is required.");
      return;
    }
    if (questions.length === 0) {
      setError("Add at least one question.");
      return;
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim() || !q.optionA.trim() || !q.optionB.trim() || !q.optionC.trim() || !q.optionD.trim()) {
        setError(`Question ${i + 1}: All fields are required.`);
        return;
      }
    }

    const parsedDuration = durationInMins.trim() ? parseInt(durationInMins, 10) : undefined;
    if (parsedDuration !== undefined && (isNaN(parsedDuration) || parsedDuration < 1)) {
      setError("Duration must be a positive number of minutes.");
      return;
    }

    // Validate schedule times if provided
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

    setLoading(true);
    try {
      // Convert datetime-local format to ISO-8601 with timezone
      const startTimeISO = startTime ? new Date(startTime).toISOString() : undefined;
      const endTimeISO = endTime ? new Date(endTime).toISOString() : undefined;
      
      await createQuiz({ 
        title, 
        description, 
        durationInMins: parsedDuration, 
        questions,
        assignedStudentIds: selectedStudentIds.length > 0 ? selectedStudentIds : undefined,
        startTime: startTimeISO,
        endTime: endTimeISO
      });
      router.push("/teacher");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quiz");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push("/teacher")}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>

      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-primary shadow-md">
          <BookOpen className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Create New Quiz
          </h1>
          <p className="text-sm text-muted-foreground">
            Define quiz details and add multiple choice questions
          </p>
        </div>
      </div>

      {/* Alternative methods */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Card className="group border-violet-200 bg-violet-50/50 hover:bg-violet-50 transition-colors">
          <Link href="/teacher/ai-generate" className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-violet-900 group-hover:underline">Use AI Generator</h4>
              <p className="text-xs text-violet-700/70">Create a quiz instantly using AI</p>
            </div>
          </Link>
        </Card>
        <Card className="group border-cyan-200 bg-cyan-50/50 hover:bg-cyan-50 transition-colors">
          <Link href="/teacher/upload" className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-sm">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-cyan-900 group-hover:underline">Excel Import</h4>
              <p className="text-xs text-cyan-700/70">Bulk upload from your spreadsheet</p>
            </div>
          </Link>
        </Card>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Quiz Info */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Quiz Details</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="e.g. Java Fundamentals"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of the quiz..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="duration" className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Duration (minutes)
                <span className="text-xs text-muted-foreground font-normal">
                  — optional, leave blank for no timer
                </span>
              </Label>
              <Input
                id="duration"
                type="number"
                min="1"
                placeholder="e.g. 30"
                value={durationInMins}
                onChange={(e) => setDurationInMins(e.target.value)}
                className="max-w-[160px]"
              />
            </div>

            {/* Schedule Section */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Schedule Quiz (Optional)
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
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
            </div>
          </CardContent>
        </Card>

        {/* Student Assignment */}
        <div className="mb-6">
          <StudentSelector
            selectedStudentIds={selectedStudentIds}
            onSelectionChange={setSelectedStudentIds}
          />
        </div>

        {/* Questions */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            Questions ({questions.length})
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
            <PlusCircle className="h-4 w-4" />
            Add Question
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {questions.map((q, i) => (
            <Card key={i} accent="primary" className="animate-fade-in-up">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-primary">
                    Question {i + 1}
                  </span>
                  {questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10"
                      onClick={() => removeQuestion(i)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label>Question Text</Label>
                    <Textarea
                      placeholder="Enter your question..."
                      value={q.questionText}
                      onChange={(e) => updateQuestion(i, "questionText", e.target.value)}
                      rows={2}
                      required
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["A", "B", "C", "D"] as const).map((key) => (
                      <div key={key} className="flex flex-col gap-2">
                        <Label>Option {key}</Label>
                        <Input
                          placeholder={`Option ${key}`}
                          value={q[`option${key}` as keyof QuestionRequest] as string}
                          onChange={(e) =>
                            updateQuestion(i, `option${key}` as keyof QuestionRequest, e.target.value)
                          }
                          required
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label>Correct Answer(s)</Label>
                      <Select
                        value={q.correctAnswer}
                        onValueChange={(val) =>
                          updateQuestion(i, "correctAnswer", val)
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="A">Option A</SelectItem>
                          <SelectItem value="B">Option B</SelectItem>
                          <SelectItem value="C">Option C</SelectItem>
                          <SelectItem value="D">Option D</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Single correct answer
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Marks</Label>
                      <Input
                        type="number"
                        min="1"
                        placeholder="1"
                        value={q.mark || 1}
                        onChange={(e) =>
                          updateQuestion(i, "mark", parseInt(e.target.value) || 1)
                        }
                        required
                      />
                      <p className="text-xs text-muted-foreground">
                        Points for this question
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Multiple Correct Answers (Optional)</Label>
                    <div className="flex flex-wrap gap-2">
                      {(["A", "B", "C", "D"] as const).map((key) => (
                        <label key={key} className="flex items-center gap-2 rounded-md border px-3 py-2 cursor-pointer hover:bg-muted">
                          <input
                            type="checkbox"
                            checked={q.correctAnswers?.includes(key) || false}
                            onChange={(e) => {
                              const current = q.correctAnswers || [];
                              const updated = e.target.checked
                                ? [...current, key]
                                : current.filter(a => a !== key);
                              updateQuestion(i, "correctAnswers", updated);
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary"
                          />
                          <span className="text-sm">{key}</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Check multiple options if question has more than one correct answer
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.push("/teacher")}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" className="flex-1" disabled={loading}>
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Create Quiz
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
