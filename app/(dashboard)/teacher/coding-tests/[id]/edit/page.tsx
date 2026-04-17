"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, updateCodingTest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save } from "lucide-react";

/** Parses a date that may be an ISO string or a Jackson array [y,m,d,h,min,s] */
function parseDateToInputValue(value: any): string {
  if (!value) return "";
  let date: Date;
  if (Array.isArray(value) && value.length >= 6) {
    // Jackson array: months are 1-indexed in Java, 0-indexed in JS
    date = new Date(value[0], value[1] - 1, value[2], value[3], value[4], value[5]);
  } else {
    date = new Date(value);
  }
  if (isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

export default function EditCodingTestPage() {
  const params = useParams();
  const router = useRouter();
  const testId = String(params.id);

  const { data: test, isLoading: testLoading } = useSWR<any>(`/api/coding-tests/${testId}`, fetcher);
  const { data: questions } = useSWR<any[]>("/api/coding-questions", fetcher);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationInMins, setDurationInMins] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);

  // Guard: only initialize form once when test data first arrives
  const initializedRef = useRef(false);

  // Pre-fill form when test data loads
  useEffect(() => {
    if (!test || initializedRef.current) return;
    initializedRef.current = true;

    setTitle(test.title || "");
    setDescription(test.description || "");
    setDurationInMins(test.durationInMins?.toString() || "");
    setStartTime(parseDateToInputValue(test.startTime));
    setEndTime(parseDateToInputValue(test.endTime));

    if (test.questions) {
      setSelectedQuestions(test.questions.map((q: any) => q.id));
    }
  }, [test]);

  const handleQuestionToggle = (questionId: string) => {
    setSelectedQuestions((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (selectedQuestions.length === 0) {
      setError("Please select at least one coding question");
      return;
    }

    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        description: description.trim(),
        durationInMins: durationInMins ? parseInt(durationInMins) : undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        questionIds: selectedQuestions,
      };

      await updateCodingTest(testId, data);
      router.push("/teacher/coding-tests");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update coding test");
    } finally {
      setSaving(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "EASY":
        return "bg-green-100 text-green-700 border-green-200";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "HARD":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  if (testLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/teacher/coding-tests")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Coding Tests
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Edit Coding Test</h1>
        <p className="text-muted-foreground">Update coding test details and questions</p>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="p-4">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <h3 className="text-lg font-semibold">Basic Information</h3>

            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  value={durationInMins}
                  onChange={(e) => setDurationInMins(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time (optional)</Label>
                <Input
                  id="startTime"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endTime">End Time (optional)</Label>
                <Input
                  id="endTime"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Select Questions */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold">Select Coding Questions</h3>
              <p className="text-sm text-muted-foreground">
                Choose questions to include in this test ({selectedQuestions.length} selected)
              </p>
            </div>

            {questions && questions.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {questions.map((question: any) => {
                  const isChecked = selectedQuestions.includes(question.id);
                  return (
                    <div
                      key={question.id}
                      className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleQuestionToggle(question.id)}
                    >
                      <Checkbox
                        checked={isChecked}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{question.title}</span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded border ${getDifficultyColor(
                              question.difficulty
                            )}`}
                          >
                            {question.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {question.description?.substring(0, 100)}...
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No coding questions available.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/teacher/coding-tests")}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Update Test
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
