"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { fetcher, deleteCodingTest, toggleCodingTestActive } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Users, BookOpen, BarChart3, Power, PowerOff } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminCodingTestsPage() {
  const router = useRouter();
  const { data: tests, isLoading, mutate } = useSWR<any[]>("/api/coding-tests", fetcher);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [testToDelete, setTestToDelete] = useState<{ id: string; title: string } | null>(null);

  const handleDeleteClick = (id: string, title: string) => {
    setTestToDelete({ id, title });
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!testToDelete) return;
    
    setDeletingId(testToDelete.id);
    try {
      await deleteCodingTest(testToDelete.id);
      mutate();
      toast.success("Test deleted successfully");
      setDeleteDialogOpen(false);
      setTestToDelete(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete test");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (id: string) => {
    setTogglingId(id);
    try {
      await toggleCodingTestActive(id);
      mutate();
      toast.success("Test status updated successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to toggle test status");
    } finally {
      setTogglingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Coding Tests</h1>
          <p className="text-muted-foreground">
            Manage coding tests and assignments
          </p>
        </div>
        <Button onClick={() => router.push("/admin/coding-tests/create")}>
          <Plus className="mr-2 h-4 w-4" />
          Create Test
        </Button>
      </div>

      {tests && tests.length > 0 ? (
        <div className="grid gap-4">
          {tests.map((test: any) => (
            <Card key={test.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{test.title}</h3>
                      <Badge variant={test.isActive ? "default" : "secondary"}>
                        {test.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      {test.description || "No description"}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-4 w-4" />
                        <span>{test.totalQuestions || 0} questions</span>
                      </div>
                      {test.durationInMins && (
                        <div>Duration: {test.durationInMins} minutes</div>
                      )}
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        <span>{test.assignedStudentsCount || 0} students</span>
                      </div>
                      <div>Created by: {test.createdByName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(test.id)}
                      disabled={togglingId === test.id}
                    >
                      {test.isActive ? (
                        <PowerOff className="h-4 w-4" />
                      ) : (
                        <Power className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/coding-tests/${test.id}/leaderboard`)}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/coding-tests/${test.id}/assign`)}
                    >
                      <Users className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/admin/coding-tests/${test.id}/edit`)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteClick(test.id, test.title)}
                      disabled={deletingId === test.id}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No coding tests yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first coding test to get started
            </p>
            <Button onClick={() => router.push("/admin/coding-tests/create")}>
              <Plus className="mr-2 h-4 w-4" />
              Create Test
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Coding Test</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{testToDelete?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deletingId !== null}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deletingId !== null}>
              {deletingId ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
