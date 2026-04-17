"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, createCodingTest, assignCodingTestToStudents } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save, Search, Users } from "lucide-react";

export default function CreateCodingTestPage() {
  const router = useRouter();
  const { data: questions } = useSWR<any[]>("/api/coding-questions", fetcher);
  const { data: allStudents } = useSWR<any[]>("/api/users/students", fetcher);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationInMins, setDurationInMins] = useState("120");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");

  const handleQuestionToggle = (questionId: string) => {
    setSelectedQuestions((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudents((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const filteredStudents = (allStudents ?? []).filter((s: any) =>
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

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
      const created = await createCodingTest({
        title: title.trim(),
        description: description.trim(),
        durationInMins: durationInMins ? parseInt(durationInMins) : undefined,
        startTime: startTime || undefined,
        endTime: endTime || undefined,
        questionIds: selectedQuestions,
      });

      // Assign selected students immediately after creation
      if (selectedStudents.length > 0) {
        await assignCodingTestToStudents(created.id, { studentIds: selectedStudents });
      }

      router.push("/teacher/coding-tests");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create coding test");
    } finally {
      setSaving(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "EASY":   return "bg-green-100 text-green-700 border-green-200";
      case "MEDIUM": return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "HARD":   return "bg-red-100 text-red-700 border-red-200";
      default:       return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/teacher/coding-tests")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Coding Tests
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Coding Test</h1>
        <p className="text-muted-foreground">
          Create a new coding test and optionally assign it to students right away
        </p>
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
                placeholder="e.g., Midterm Coding Exam"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the coding test..."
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
                  placeholder="120"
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
              <h3 className="text-lg font-semibold">Select Coding Questions *</h3>
              <p className="text-sm text-muted-foreground">
                {selectedQuestions.length} question{selectedQuestions.length !== 1 ? "s" : ""} selected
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
                          <span className={`text-xs px-2 py-0.5 rounded border ${getDifficultyColor(question.difficulty)}`}>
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
                <Button
                  type="button"
                  variant="link"
                  onClick={() => router.push("/teacher/coding/create")}
                >
                  Create coding questions first
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Assign Students */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <h3 className="text-lg font-semibold">Assign to Students</h3>
                <p className="text-sm text-muted-foreground">
                  {selectedStudents.length > 0
                    ? `${selectedStudents.length} student${selectedStudents.length !== 1 ? "s" : ""} selected — they will see this test immediately`
                    : "Optional — you can also assign later from the test list"}
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search students by name or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Select all / clear */}
            {filteredStudents.length > 0 && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedStudents(filteredStudents.map((s: any) => s.id))}
                >
                  Select All
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedStudents([])}
                >
                  Clear
                </Button>
              </div>
            )}

            {filteredStudents.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {filteredStudents.map((student: any) => {
                  const isChecked = selectedStudents.includes(student.id);
                  return (
                    <div
                      key={student.id}
                      className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleStudentToggle(student.id)}
                    >
                      <Checkbox
                        checked={isChecked}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1">
                        <div className="font-medium text-sm">{student.name}</div>
                        <div className="text-xs text-muted-foreground">{student.email}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-sm text-muted-foreground">
                {allStudents === undefined
                  ? "Loading students..."
                  : studentSearch
                  ? "No students match your search"
                  : "No students found"}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Submit */}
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
                {selectedStudents.length > 0
                  ? `Create & Assign to ${selectedStudents.length} Student${selectedStudents.length !== 1 ? "s" : ""}`
                  : "Create Test"}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
