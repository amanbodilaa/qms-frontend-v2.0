"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Code2 } from "lucide-react";

export default function SubmissionsPage() {
  const router = useRouter();
  const { data: submissions, isLoading } = useSWR<any[]>(
    "/api/coding-questions/submissions/history",
    fetcher
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PASSED":
        return "bg-green-100 text-green-700 border-green-200";
      case "PARTIAL":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "FAILED":
        return "bg-red-100 text-red-700 border-red-200";
      case "COMPILATION_ERROR":
        return "bg-orange-100 text-orange-700 border-orange-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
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
      <Button variant="ghost" size="sm" onClick={() => router.push("/coding")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Problems
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Submissions</h1>
        <p className="text-muted-foreground">
          View your submission history and results
        </p>
      </div>

      {submissions && submissions.length > 0 ? (
        <div className="space-y-4">
          {submissions.map((submission: any) => (
            <Card
              key={submission.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => router.push(`/coding/submissions/${submission.id}`)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">
                        {submission.questionTitle}
                      </h3>
                      <Badge className={getStatusColor(submission.status)}>
                        {submission.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                      <div className="flex items-center gap-1">
                        <Code2 className="h-4 w-4" />
                        <span className="capitalize">{submission.language}</span>
                      </div>
                      <div>
                        Score: <span className="font-medium">{submission.score?.toFixed(1)}%</span>
                      </div>
                      <div>
                        {submission.passedTestCases} / {submission.totalTestCases} passed
                      </div>
                      {submission.executionTime && (
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>{submission.executionTime.toFixed(2)} ms</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Submitted {new Date(submission.submittedAt).toLocaleString()}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm">
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Code2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No submissions yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Start solving coding problems to see your submissions here
            </p>
            <Button onClick={() => router.push("/coding")}>
              Browse Problems
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
