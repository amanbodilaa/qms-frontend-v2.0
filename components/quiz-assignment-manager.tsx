"use client";

import { useState, useEffect } from "react";
import { getAssignedStudents, assignQuizToStudents, getStudents } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Users, Search, Save, X } from "lucide-react";
import type { UserResponse } from "@/lib/types";

interface QuizAssignmentManagerProps {
  quizId: string;
}

export function QuizAssignmentManager({ quizId }: QuizAssignmentManagerProps) {
  const [assignedStudents, setAssignedStudents] = useState<UserResponse[]>([]);
  const [allStudents, setAllStudents] = useState<UserResponse[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<UserResponse[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [emailFilter, setEmailFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadData();
  }, [quizId]);

  useEffect(() => {
    if (emailFilter.trim()) {
      const filtered = allStudents.filter(student =>
        student.email.toLowerCase().includes(emailFilter.toLowerCase())
      );
      setFilteredStudents(filtered);
    } else {
      setFilteredStudents(allStudents);
    }
  }, [emailFilter, allStudents]);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [assigned, all] = await Promise.all([
        getAssignedStudents(quizId),
        getStudents()
      ]);
      setAssignedStudents(assigned);
      setAllStudents(all);
      setFilteredStudents(all);
      setSelectedIds(assigned.map(s => s.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await assignQuizToStudents(quizId, { studentIds: selectedIds });
      setSuccess("Quiz assignments updated successfully!");
      await loadData();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save assignments");
    } finally {
      setSaving(false);
    }
  }

  function toggleStudent(studentId: string) {
    if (selectedIds.includes(studentId)) {
      setSelectedIds(selectedIds.filter(id => id !== studentId));
    } else {
      setSelectedIds([...selectedIds, studentId]);
    }
  }

  function selectAll() {
    setSelectedIds(filteredStudents.map(s => s.id));
  }

  function clearAll() {
    setSelectedIds([]);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Manage Student Assignments
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {selectedIds.length} student(s) selected
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={selectAll}
              disabled={loading}
            >
              Select All
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearAll}
              disabled={loading}
            >
              Clear
            </Button>
          </div>
        </div>

        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Filter by email..."
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {emailFilter ? "No students match your filter" : "No students found"}
          </div>
        ) : (
          <div className="mb-4 max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">
            {filteredStudents.map((student) => (
              <label
                key={student.id}
                className="flex cursor-pointer items-center gap-3 rounded-md p-2 transition-colors hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.includes(student.id)}
                  onChange={() => toggleStudent(student.id)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium">{student.name}</div>
                  <div className="text-xs text-muted-foreground">{student.email}</div>
                </div>
              </label>
            ))}
          </div>
        )}

        <Button
          onClick={handleSave}
          disabled={saving || loading}
          className="w-full"
        >
          {saving ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Assignments
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
