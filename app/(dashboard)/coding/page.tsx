"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Code2, Search, Trophy, Clock, CheckCircle, Plus, Target, Zap } from "lucide-react";

export default function CodingProblemsPage() {
  const router = useRouter();
  const { primaryRole } = useAuth();
  const { data: problems, isLoading } = useSWR<any[]>("/api/coding-questions", fetcher);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");

  const isTeacher = primaryRole === "TEACHER" || primaryRole === "ADMIN";

  const filteredProblems = problems?.filter((problem: any) => {
    const matchesSearch = problem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         problem.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = difficultyFilter === "ALL" || problem.difficulty === difficultyFilter;
    return matchesSearch && matchesDifficulty;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "EASY":
        return "bg-green-100 text-green-700 border-green-200";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "HARD":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case "EASY":
        return <Target className="h-4 w-4 text-green-600" />;
      case "MEDIUM":
        return <Zap className="h-4 w-4 text-yellow-600" />;
      case "HARD":
        return <Trophy className="h-4 w-4 text-red-600" />;
      default:
        return <Code2 className="h-4 w-4 text-gray-600" />;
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
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-accent to-secondary p-8 md:p-12 text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -z-0" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -z-0" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-xl">
                  <Code2 className="h-8 w-8" />
                </div>
                <div>
                  <h1 className="text-4xl md:text-5xl font-black tracking-tight">Coding Problems</h1>
                  <p className="mt-2 text-lg text-white/90 font-medium">Practice, learn, and master algorithms</p>
                </div>
              </div>
            </div>
            {isTeacher && (
              <Button 
                onClick={() => router.push("/teacher/coding")}
                size="lg" 
                variant="secondary" 
                className="bg-white text-primary hover:bg-white/90 shadow-xl"
              >
                <Plus className="mr-2 h-5 w-5" />
                Manage Questions
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search problems by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 text-base"
          />
        </div>
        <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
          <SelectTrigger className="w-48 h-12">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Difficulties</SelectItem>
            <SelectItem value="EASY">Easy</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HARD">Hard</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Problems List */}
      {filteredProblems && filteredProblems.length > 0 ? (
        <div className="grid gap-6">
          {filteredProblems.map((problem: any, index: number) => (
            <Card
              key={problem.id}
              className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer animate-fade-in-up"
              style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'both' }}
              onClick={() => router.push(`/coding/${problem.id}`)}
            >
              <CardContent className="p-8">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-lg group-hover:scale-110 transition-transform duration-300">
                        {getDifficultyIcon(problem.difficulty)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                            {problem.title}
                          </h3>
                          <Badge className={getDifficultyColor(problem.difficulty)}>
                            {problem.difficulty}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                          {problem.description.substring(0, 200)}...
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-full">
                        <Clock className="h-4 w-4" />
                        <span className="font-semibold">{problem.timeLimit}s</span>
                      </div>
                      <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-full">
                        <CheckCircle className="h-4 w-4" />
                        <span className="font-semibold">{problem.totalTestCases} test cases</span>
                      </div>
                      <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-full">
                        <span className="font-semibold">{Math.round(problem.memoryLimit / 1024)}MB memory</span>
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="lg"
                    className="ml-4 group-hover:bg-primary group-hover:text-white transition-all duration-300"
                  >
                    Solve Problem
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-2 border-dashed">
          <CardContent className="p-16 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted mx-auto mb-6">
              <Code2 className="h-10 w-10 text-muted-foreground/40" />
            </div>
            <h3 className="text-2xl font-bold mb-3">No problems found</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {searchQuery || difficultyFilter !== "ALL"
                ? "Try adjusting your search filters to find more problems"
                : "Be the first to create a coding problem for students to solve"}
            </p>
            {!searchQuery && difficultyFilter === "ALL" && isTeacher && (
              <Button onClick={() => router.push("/teacher/coding/create")} size="lg">
                <Plus className="mr-2 h-5 w-5" />
                Create First Problem
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
