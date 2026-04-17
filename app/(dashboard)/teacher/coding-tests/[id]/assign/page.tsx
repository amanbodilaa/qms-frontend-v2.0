"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, assignCodingTestToStudents, getStudents } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Users, Send } from "lucide-react";

export default function AssignCodingTestPage() {
  const params = useParams();
  const router = useRouter();
  const testId = String(params.id);

  const { data: test } = useSWR<any>(`/api/coding-tests/${testId}`, fetcher);
  const { data: assignedStudents } = useSWR<any[]>(
    `/api/coding-tests/${testId}/assigned-students`,
    fetcher
  );
  const { data: allStudents } = useSWR<any[]>("/api/users/students", fetcher);

  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState("");

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudents((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleAssign = async () => {
    if (selectedStudents.length === 0) {
      setError("Please select at least one student");
      return;
    }

    setAssigning(true);
    setError("");
    try {
      await assignCodingTestToStudents(testId, { studentIds: selectedStudents });
      router.push("/teacher/coding-tests");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign test");
    } finally {
      setAssigning(false);
    }
  };

  const filteredStudents = allStudents?.filter((student: any) =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const assignedStudentIds = assignedStudents?.map((s: any) => s.id) || [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/teacher/coding-tests")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Coding Tests
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assign Coding Test</h1>
        <p className="text-muted-foreground">
          {test?.title} - Select students to assign this test
        </p>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="p-4">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Select Students</h3>
              <p className="text-sm text-muted-foreground">
                {selectedStudents.length} student(s) selected
              </p>
            </div>
            <Button onClick={handleAssign} disabled={assigning || selectedStudents.length === 0}>
              {assigning ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Assign Test
                </>
              )}
            </Button>
          </div>

          <Input
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {filteredStudents && filteredStudents.length > 0 ? (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredStudents.map((student: any) => {
                const isAssigned = assignedStudentIds.includes(student.id);
                const isChecked = selectedStudents.includes(student.id) || isAssigned;
                return (
                  <div
                    key={student.id}
                    className={`flex items-center gap-3 p-3 border rounded-lg ${
                      isAssigned
                        ? "bg-muted/50 cursor-not-allowed"
                        : "hover:bg-muted/50 cursor-pointer"
                    }`}
                    onClick={() => !isAssigned && handleStudentToggle(student.id)}
                  >
                    <Checkbox
                      checked={isChecked}
                      disabled={isAssigned}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1">
                      <div className="font-medium">{student.name}</div>
                      <div className="text-sm text-muted-foreground">{student.email}</div>
                    </div>
                    {isAssigned && (
                      <span className="text-xs text-muted-foreground">Already assigned</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No students found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
