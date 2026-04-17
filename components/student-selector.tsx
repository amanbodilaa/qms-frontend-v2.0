"use client";

import { useState, useEffect } from "react";
import { getStudents } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, X, Users } from "lucide-react";
import type { UserResponse } from "@/lib/types";

interface StudentSelectorProps {
  selectedStudentIds: string[];
  onSelectionChange: (studentIds: string[]) => void;
}

export function StudentSelector({ selectedStudentIds, onSelectionChange }: StudentSelectorProps) {
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<UserResponse[]>([]);
  const [emailFilter, setEmailFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (emailFilter.trim()) {
      const filtered = students.filter(student =>
        student.email.toLowerCase().includes(emailFilter.toLowerCase())
      );
      setFilteredStudents(filtered);
    } else {
      setFilteredStudents(students);
    }
  }, [emailFilter, students]);

  async function loadStudents() {
    setLoading(true);
    setError("");
    try {
      const data = await getStudents();
      setStudents(data);
      setFilteredStudents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load students");
    } finally {
      setLoading(false);
    }
  }

  function toggleStudent(studentId: string) {
    if (selectedStudentIds.includes(studentId)) {
      onSelectionChange(selectedStudentIds.filter(id => id !== studentId));
    } else {
      onSelectionChange([...selectedStudentIds, studentId]);
    }
  }

  function selectAll() {
    onSelectionChange(filteredStudents.map(s => s.id));
  }

  function clearAll() {
    onSelectionChange([]);
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <Label className="text-base font-bold">Assign to Students</Label>
          </div>
          <span className="text-sm text-muted-foreground">
            {selectedStudentIds.length} selected
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mb-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Filter by email..."
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={selectAll}
            disabled={loading || filteredStudents.length === 0}
          >
            Select All
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearAll}
            disabled={loading || selectedStudentIds.length === 0}
          >
            Clear
          </Button>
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
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">
            {filteredStudents.map((student) => (
              <label
                key={student.id}
                className="flex cursor-pointer items-center gap-3 rounded-md p-2 transition-colors hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={selectedStudentIds.includes(student.id)}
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

        <p className="mt-3 text-xs text-muted-foreground">
          Select students who should have access to this quiz. Leave empty to not assign to anyone initially.
        </p>
      </CardContent>
    </Card>
  );
}
