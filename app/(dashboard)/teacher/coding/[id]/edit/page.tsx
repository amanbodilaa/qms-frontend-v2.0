"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, updateCodingQuestion } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";

interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

export default function EditCodingQuestionPage() {
  const params = useParams();
  const router = useRouter();
  const questionId = String(params.id);

  const { data: question, isLoading } = useSWR<any>(
    `/api/coding-questions/${questionId}`,
    fetcher
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState("EASY");
  const [timeLimit, setTimeLimit] = useState("5");
  const [memoryLimit, setMemoryLimit] = useState("256000");
  const [testCases, setTestCases] = useState<TestCase[]>([
    { input: "", expectedOutput: "", isHidden: false },
  ]);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (!question || initializedRef.current) return;
    initializedRef.current = true;

    setTitle(question.title);
    setDescription(question.description);
    setDifficulty(question.difficulty);
    setTimeLimit(String(question.timeLimit));
    setMemoryLimit(String(question.memoryLimit));

    const allTestCases = question.visibleTestCases || [];
    if (allTestCases.length > 0) {
      setTestCases(
        allTestCases.map((tc: any) => ({
          input: tc.input || "",
          expectedOutput: tc.expectedOutput || "",
          isHidden: tc.isHidden || false,
        }))
      );
    }
  }, [question]);

  const addTestCase = () => {
    setTestCases([...testCases, { input: "", expectedOutput: "", isHidden: false }]);
  };

  const removeTestCase = (index: number) => {
    if (testCases.length > 1) {
      setTestCases(testCases.filter((_, i) => i !== index));
    }
  };

  const updateTestCase = (index: number, field: keyof TestCase, value: string | boolean) => {
    const updated = [...testCases];
    updated[index] = { ...updated[index], [field]: value };
    setTestCases(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (!description.trim()) {
      setError("Description is required");
      return;
    }
    if (testCases.length === 0) {
      setError("At least one test case is required");
      return;
    }

    const invalidTestCase = testCases.find((tc) => !tc.expectedOutput.trim());
    if (invalidTestCase) {
      setError("All test cases must have expected output");
      return;
    }

    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        timeLimit: parseInt(timeLimit),
        memoryLimit: parseInt(memoryLimit),
        testCases: testCases.map((tc) => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          isHidden: tc.isHidden,
        })),
      };

      await updateCodingQuestion(questionId, data);
      router.push("/teacher/coding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update coding question");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">Question not found.</p>
        <Button className="mt-4" onClick={() => router.push("/teacher/coding")}>
          Back to Questions
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/teacher/coding")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Coding Questions
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Edit Coding Question</h1>
        <p className="text-muted-foreground">Update the coding problem details</p>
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
                placeholder="e.g., Two Sum"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Problem Description *</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, include examples, constraints, etc."
                rows={10}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty *</Label>
                <Select value={difficulty} onValueChange={setDifficulty}>
                  <SelectTrigger id="difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EASY">Easy</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HARD">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timeLimit">Time Limit (seconds) *</Label>
                <Input
                  id="timeLimit"
                  type="number"
                  min="1"
                  max="60"
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="memoryLimit">Memory Limit (KB) *</Label>
                <Input
                  id="memoryLimit"
                  type="number"
                  min="128000"
                  max="512000"
                  step="1000"
                  value={memoryLimit}
                  onChange={(e) => setMemoryLimit(e.target.value)}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Test Cases */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Test Cases</h3>
                <p className="text-sm text-muted-foreground">
                  Update test cases for validation
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addTestCase}>
                <Plus className="h-4 w-4 mr-2" />
                Add Test Case
              </Button>
            </div>

            <div className="space-y-4">
              {testCases.map((testCase, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Test Case {index + 1}</h4>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={testCase.isHidden}
                            onChange={(e) =>
                              updateTestCase(index, "isHidden", e.target.checked)
                            }
                            className="rounded"
                          />
                          <span className="text-muted-foreground">Hidden</span>
                        </label>
                        {testCases.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeTestCase(index)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`input-${index}`}>Input</Label>
                      <Textarea
                        id={`input-${index}`}
                        value={testCase.input}
                        onChange={(e) => updateTestCase(index, "input", e.target.value)}
                        placeholder="Enter input (can be empty)"
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`output-${index}`}>Expected Output *</Label>
                      <Textarea
                        id={`output-${index}`}
                        value={testCase.expectedOutput}
                        onChange={(e) =>
                          updateTestCase(index, "expectedOutput", e.target.value)
                        }
                        placeholder="Enter expected output"
                        rows={3}
                        required
                      />
                    </div>

                    {testCase.isHidden && (
                      <p className="text-xs text-muted-foreground">
                        🔒 This test case is hidden from students
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/teacher/coding")}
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
                Update Question
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
