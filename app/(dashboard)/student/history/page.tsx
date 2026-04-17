"use client";

import useSWR from "swr";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetcher } from "@/lib/api";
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
import { ArrowLeft, History, Trophy, Eye } from "lucide-react";
import type { QuizAttemptDTO } from "@/lib/types";

export default function StudentHistoryPage() {
  const router = useRouter();
  const { data: attempts, isLoading } = useSWR<QuizAttemptDTO[]>(
    "/api/attempts/history",
    fetcher
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4"
        onClick={() => router.push("/student")}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>

      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#BC8CFF]/15 border border-[#BC8CFF]/30">
          <History className="h-5 w-5 text-[#BC8CFF]" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Attempt History
          </h1>
          <p className="text-sm text-muted-foreground">
            Review all your past quiz attempts and scores
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : !attempts || attempts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Trophy className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            No attempts yet. Go take a quiz!
          </p>
          <Button onClick={() => router.push("/student")}>Browse Quizzes</Button>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quiz ID</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Started</TableHead>
              <TableHead>Finished</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attempts.map((a) => {
              const scoreValue = a.score ?? null;
              return (
                <TableRow key={a.quizAttemptId}>
                  <TableCell className="font-medium">
                    Quiz #{a.quizId}
                  </TableCell>
                  <TableCell>
                    <span className="font-bold">
                      {scoreValue === null ? "N/A" : `${scoreValue} marks`}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        a.status === "ATTEMPTED" ? "success" : "warning"
                      }
                    >
                      {a.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {a.startTime
                      ? new Date(a.startTime).toLocaleDateString()
                      : "N/A"}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {a.endTime
                      ? new Date(a.endTime).toLocaleDateString()
                      : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    {a.status === "ATTEMPTED" && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                      >
                        <Link href={`/student/review/${a.quizAttemptId}`}>
                          <Eye className="h-4 w-4" />
                          Review Answers
                        </Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
