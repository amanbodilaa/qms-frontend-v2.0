"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { pageFetcher, assignRole } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Users, ChevronLeft, ChevronRight } from "lucide-react";
import type { PageResponse, UserResponse } from "@/lib/types";

export default function AdminUsersPage() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const {
    data: usersPage,
    isLoading,
    mutate,
  } = useSWR<PageResponse<UserResponse>>(
    `/api/users?page=${page}&size=10`,
    pageFetcher
  );

  const users = usersPage?.data ?? [];

  async function handleRoleChange(userId: string, newRole: string) {
    setAssigningId(userId);
    setError("");
    try {
      await assignRole(userId, { role: newRole });
      mutate();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to assign role"
      );
    } finally {
      setAssigningId(null);
    }
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "accent" as const;
      case "TEACHER":
        return "secondary" as const;
      default:
        return "default" as const;
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push("/admin")}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>

      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-accent shadow-md">
          <Users className="h-5 w-5 text-accent-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            User Management
          </h1>
          <p className="text-sm text-muted-foreground">
            {usersPage
              ? `${usersPage.totalElements} total users`
              : "Loading..."}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          No users found.
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Assign Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-sm">
                    {u.id}
                  </TableCell>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {u.email}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(u.role ?? []).map((r) => (
                        <Badge key={r} variant={roleBadgeVariant(r)}>
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      onValueChange={(val) => handleRoleChange(u.id, val)}
                      disabled={assigningId === u.id}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue placeholder="Change role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STUDENT">Student</SelectItem>
                        <SelectItem value="TEACHER">Teacher</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination */}
          {usersPage && usersPage.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page + 1} of {usersPage.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!usersPage.hasNext}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
