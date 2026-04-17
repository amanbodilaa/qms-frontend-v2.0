"use client";

import Link from "next/link";
import useSWR from "swr";
import { pageFetcher } from "@/lib/api";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, BookOpen, ArrowRight, Shield } from "lucide-react";
import type { PageResponse, QuizResponse, UserResponse } from "@/lib/types";

export default function AdminDashboard() {
  const { data: usersPage, isLoading: usersLoading, error: usersError } = useSWR<
    PageResponse<UserResponse>
  >("/api/users?page=0&size=1", pageFetcher);

  const { data: quizzesPage, isLoading: quizzesLoading, error: quizzesError } = useSWR<
    PageResponse<QuizResponse>
  >("/api/quizzes?page=0&size=1", pageFetcher);

  const fetchError = usersError || quizzesError;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#3FB950]/15 border border-[#3FB950]/30">
          <Shield className="h-5 w-5 text-[#3FB950]" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-muted-foreground">
            Manage users, quizzes, and system settings.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        {fetchError && (
          <div className="col-span-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {fetchError instanceof Error ? fetchError.message : "Failed to load data — try logging out and back in."}
          </div>
        )}
        <StatsCard
          title="Total Users"
          value={usersLoading ? "..." : usersPage?.totalElements ?? 0}
          icon={Users}
          accent="accent"
        />
        <StatsCard
          title="Total Quizzes"
          value={quizzesLoading ? "..." : quizzesPage?.totalElements ?? 0}
          icon={BookOpen}
          accent="primary"
        />
      </div>

      {/* Quick links */}
      <h2 className="mb-4 text-xl font-bold">Management</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card accent="accent" className="group cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg">
          <Link href="/admin/users">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3FB950]/15 border border-[#3FB950]/30 transition-transform group-hover:scale-110">
                  <Users className="h-6 w-6 text-[#3FB950]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">User Management</h3>
                  <p className="text-sm text-muted-foreground">
                    View, search, and assign roles to users
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </CardContent>
          </Link>
        </Card>
        <Card accent="primary" className="group cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg">
          <Link href="/admin/quizzes">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#58A6FF]/15 border border-[#58A6FF]/30 transition-transform group-hover:scale-110">
                  <BookOpen className="h-6 w-6 text-[#58A6FF]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Quiz Management</h3>
                  <p className="text-sm text-muted-foreground">
                    View and activate quizzes across the system
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </CardContent>
          </Link>
        </Card>
      </div>
    </div>
  );
}
