"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ROLE_ROUTES } from "@/lib/constants";
import { Brain, Zap, Trophy, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function HomePage() {
  const { user, primaryRole, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user && primaryRole) {
      router.replace(ROLE_ROUTES[primaryRole]);
    }
  }, [user, primaryRole, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (user) return null;

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero opacity-95" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.15),transparent_50%)]" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center lg:py-36">
          <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-2xl">
            <Brain className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-balance text-4xl font-extrabold tracking-tight text-primary-foreground sm:text-5xl lg:text-7xl">
            QuizPro
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-lg text-primary-foreground/80 sm:text-xl">
            The boldest quiz management platform. Create, take, and master
            quizzes with a vibrant, modern experience.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button size="xl" variant="outline" className="border-white/40 bg-white/10 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button size="xl" className="bg-white text-foreground hover:bg-white/90 shadow-xl" asChild>
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <h2 className="text-balance text-center text-3xl font-extrabold tracking-tight lg:text-4xl">
          Everything you need
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-muted-foreground">
          A complete platform for students, teachers, and administrators.
        </p>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: BookOpen,
              title: "Browse & Take Quizzes",
              desc: "Explore a library of quizzes and test your knowledge with an immersive quiz-taking experience.",
              color: "gradient-primary",
            },
            {
              icon: Zap,
              title: "Create Quizzes Instantly",
              desc: "Teachers can build quizzes with multiple choice questions in minutes using our intuitive form builder.",
              color: "gradient-secondary",
            },
            {
              icon: Trophy,
              title: "Track Your Progress",
              desc: "View detailed score breakdowns, attempt history, and see how you improve over time.",
              color: "gradient-accent",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="group rounded-2xl border bg-card p-8 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div
                className={`mb-5 flex h-14 w-14 items-center justify-center rounded-xl ${feature.color} shadow-md transition-transform group-hover:scale-110`}
              >
                <feature.icon className="h-7 w-7 text-primary-foreground" />
              </div>
              <h3 className="text-lg font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <p>QuizPro - Modern Quiz Management System</p>
      </footer>
    </main>
  );
}
