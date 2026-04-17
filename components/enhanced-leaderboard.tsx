"use client";

import { useState } from "react";
import useSWR from "swr";
import { getEnhancedLeaderboard } from "@/lib/api";
import type { LeaderboardResponse } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trophy,
  Medal,
  Award,
  Clock,
  Target,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface EnhancedLeaderboardProps {
  quizId: string;
}

export function EnhancedLeaderboard({ quizId }: EnhancedLeaderboardProps) {
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(0);

  const { data, isLoading, error } = useSWR<LeaderboardResponse>(
    `/leaderboard/${quizId}/${limit}/${page}`,
    () => getEnhancedLeaderboard(quizId, limit, page)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center py-12 text-destructive">
        Failed to load leaderboard
      </div>
    );
  }

  const { entries, stats, currentUserEntry, totalEntries } = data;
  const totalPages = Math.ceil(totalEntries / limit);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />;
    if (rank === 3) return <Award className="h-5 w-5 text-amber-600" />;
    return null;
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return "bg-yellow-100 text-yellow-800 border-yellow-300";
    if (rank === 2) return "bg-gray-100 text-gray-800 border-gray-300";
    if (rank === 3) return "bg-amber-100 text-amber-800 border-amber-300";
    return "bg-muted text-muted-foreground";
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Participants</p>
                <p className="text-2xl font-bold">{stats.totalParticipants}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Avg Score</p>
                <p className="text-2xl font-bold">{stats.averageScore.toFixed(1)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Highest</p>
                <p className="text-2xl font-bold">{stats.highestScore}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Avg Accuracy</p>
                <p className="text-2xl font-bold">{stats.averageAccuracy.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current User Rank */}
      {currentUserEntry && (
        <Card className="border-primary bg-primary/5">
          <CardHeader>
            <CardTitle className="text-sm">Your Rank</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge className={getRankBadge(currentUserEntry.rank)}>
                  #{currentUserEntry.rank}
                </Badge>
                <div>
                  <p className="font-semibold">{currentUserEntry.userName}</p>
                  <p className="text-sm text-muted-foreground">
                    {currentUserEntry.score}/{currentUserEntry.totalMarks} • {currentUserEntry.accuracy.toFixed(1)}% • {formatTime(currentUserEntry.timeTakenSeconds)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between">
        <Select value={limit.toString()} onValueChange={(v) => { setLimit(parseInt(v)); setPage(0); }}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">Top 10</SelectItem>
            <SelectItem value="50">Top 50</SelectItem>
            <SelectItem value="100">Top 100</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Leaderboard Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="p-4 text-left text-sm font-semibold">Rank</th>
                  <th className="p-4 text-left text-sm font-semibold">Student</th>
                  <th className="p-4 text-right text-sm font-semibold">Score</th>
                  <th className="p-4 text-right text-sm font-semibold">Accuracy</th>
                  <th className="p-4 text-right text-sm font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {entries.map((entry) => (
                  <tr
                    key={entry.userId}
                    className={entry.rank <= 3 ? "bg-muted/30" : ""}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        {getRankIcon(entry.rank)}
                        <Badge className={getRankBadge(entry.rank)}>
                          #{entry.rank}
                        </Badge>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{entry.userName}</p>
                        <p className="text-sm text-muted-foreground">{entry.userEmail}</p>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <p className="font-semibold">{entry.score}/{entry.totalMarks}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.correctAnswers}/{entry.totalQuestions} correct
                      </p>
                    </td>
                    <td className="p-4 text-right">
                      <Badge variant="outline">{entry.accuracy.toFixed(1)}%</Badge>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {formatTime(entry.timeTakenSeconds)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
