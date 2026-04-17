"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, ArrowLeft, User } from "lucide-react";

export default function StudentCodingTestLeaderboardPage() {
  const params = useParams();
  const router = useRouter();
  const testId = String(params.id);

  const { data: test, isLoading: testLoading } = useSWR<any>(
    `/api/coding-tests/${testId}`,
    fetcher
  );

  const { data: leaderboard, isLoading: leaderboardLoading } = useSWR<any[]>(
    `/api/coding-tests/${testId}/leaderboard`,
    fetcher
  );

  const { data: attempts } = useSWR<any[]>(
    `/api/coding-tests/attempts/my-attempts`,
    fetcher
  );

  const myAttempt = attempts?.find((a: any) => a.codingTestId === testId);
  const myRank = leaderboard ? leaderboard.findIndex((entry: any) => entry.attemptId === myAttempt?.id) + 1 : 0;

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Award className="h-6 w-6 text-amber-600" />;
      default:
        return null;
    }
  };

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case 2:
        return "bg-gray-100 text-gray-700 border-gray-200";
      case 3:
        return "bg-amber-100 text-amber-700 border-amber-200";
      default:
        return "bg-blue-100 text-blue-700 border-blue-200";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  if (testLoading || leaderboardLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!test) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground mb-4">Test not found.</p>
        <Button onClick={() => router.push("/student/coding-tests")}>
          Back to Tests
        </Button>
      </div>
    );
  }

  const totalAttempts = leaderboard?.length || 0;
  const averageScore = totalAttempts > 0 && leaderboard
    ? leaderboard.reduce((sum: number, entry: any) => sum + entry.score, 0) / totalAttempts
    : 0;

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push(`/student/coding-tests/${testId}/results`)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Results
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">{test.title}</h1>
        <p className="text-muted-foreground">Leaderboard</p>
      </div>

      {/* My Performance */}
      {myAttempt && myRank > 0 && (
        <Card className="border-primary">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5" />
              Your Performance
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Your Rank</p>
                <p className="text-3xl font-bold">#{myRank}</p>
              </div>
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Your Score</p>
                <p className={`text-3xl font-bold ${getScoreColor(myAttempt.score)}`}>
                  {myAttempt.score.toFixed(1)}%
                </p>
              </div>
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Questions Solved</p>
                <p className="text-3xl font-bold">
                  {myAttempt.passedQuestions}/{myAttempt.totalQuestions}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Participants</p>
                <p className="text-3xl font-bold">{totalAttempts}</p>
              </div>
              <Trophy className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Average Score</p>
                <p className={`text-3xl font-bold ${getScoreColor(averageScore)}`}>
                  {averageScore.toFixed(1)}%
                </p>
              </div>
              <Award className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">Rankings</h3>
          {leaderboard && leaderboard.length > 0 ? (
            <div className="space-y-3">
              {leaderboard.map((entry: any, idx: number) => {
                const rank = idx + 1;
                const isMe = entry.attemptId === myAttempt?.id;
                return (
                  <div
                    key={entry.attemptId}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      isMe
                        ? "bg-primary/10 border-primary"
                        : rank <= 3
                        ? "bg-gradient-to-r from-muted to-background"
                        : "bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex items-center justify-center w-12">
                        {getRankIcon(rank) || (
                          <Badge className={getRankBadge(rank)}>#{rank}</Badge>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-lg">
                          {entry.studentName}
                          {isMe && (
                            <Badge variant="outline" className="ml-2">
                              You
                            </Badge>
                          )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {entry.passedQuestions}/{entry.totalQuestions} questions solved
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-center min-w-[80px]">
                        <p className="text-sm text-muted-foreground">Score</p>
                        <p className={`font-bold text-2xl ${getScoreColor(entry.score)}`}>
                          {entry.score.toFixed(1)}%
                        </p>
                      </div>

                      <div className="text-center min-w-[150px]">
                        <p className="text-sm text-muted-foreground">Submitted</p>
                        <p className="text-xs">
                          {new Date(entry.submittedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center">
              <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No submissions yet</h3>
              <p className="text-sm text-muted-foreground">
                Be the first to complete this test!
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={() => router.push("/student/coding-tests")}
        >
          Back to Tests
        </Button>
        {myAttempt && (
          <Button
            onClick={() => router.push(`/student/coding-tests/${testId}/results`)}
          >
            View My Results
          </Button>
        )}
      </div>
    </div>
  );
}
