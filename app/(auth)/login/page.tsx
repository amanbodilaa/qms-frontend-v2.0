"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { login } from "@/lib/api";
import { ROLE_ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brain, ArrowRight } from "lucide-react";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8090";

// Google "G" SVG icon — no external dependency needed
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login({ email, password });
      loginUser(data);
      const roles = data.roles as Array<keyof typeof ROLE_ROUTES>;
      const primary = roles.includes("ADMIN")
        ? "ADMIN"
        : roles.includes("TEACHER")
          ? "TEACHER"
          : "STUDENT";
      router.push(ROLE_ROUTES[primary]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleLogin() {
    // Redirect directly to the Spring Boot OAuth2 authorization endpoint.
    // Spring Security handles the Google redirect; on success it calls our
    // OAuth2SuccessHandler which redirects back to /oauth-success?token=...
    window.location.href = `${BACKEND_URL}/oauth2/authorization/google`;
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left panel - Hero Section */}
      <div className="hidden w-1/2 items-center justify-center gradient-hero lg:flex relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-10 right-10 w-72 h-72 bg-white/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        
        <div className="max-w-md px-12 text-center relative z-10">
          <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/20 backdrop-blur-sm shadow-2xl animate-bounce-subtle">
            <Brain className="h-12 w-12 text-white" />
          </div>
          <h2 className="text-balance text-5xl font-black tracking-tight text-white mb-6">
            Welcome to QuizPro
          </h2>
          <p className="text-xl text-white/90 leading-relaxed font-medium">
            Your AI-powered learning companion for quizzes, coding challenges, and knowledge mastery.
          </p>
          <div className="mt-8 flex items-center justify-center gap-8 text-white/80">
            <div className="text-center">
              <p className="text-3xl font-black">1000+</p>
              <p className="text-sm">Students</p>
            </div>
            <div className="w-px h-12 bg-white/30" />
            <div className="text-center">
              <p className="text-3xl font-black">500+</p>
              <p className="text-sm">Quizzes</p>
            </div>
            <div className="w-px h-12 bg-white/30" />
            <div className="text-center">
              <p className="text-3xl font-black">AI</p>
              <p className="text-sm">Powered</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - Login Form */}
      <div className="flex flex-1 items-center justify-center px-6 py-12 relative">
        {/* Mobile logo */}
        <div className="absolute top-8 left-8 lg:hidden">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary shadow-xl group-hover:scale-110 transition-transform">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-black">QuizPro</span>
          </Link>
        </div>

        <div className="w-full max-w-md mt-20 lg:mt-0">
          <div className="mb-10">
            <h1 className="text-4xl font-black tracking-tight mb-3">Sign In</h1>
            <p className="text-lg text-muted-foreground">
              Enter your credentials to access your account
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border-2 border-destructive/30 bg-destructive/10 px-5 py-4 text-sm font-bold text-destructive animate-scale-in">
              {error}
            </div>
          )}

          {/* Google OAuth button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-border bg-white px-6 py-4 text-sm font-bold text-foreground shadow-lg transition-all hover:bg-muted hover:shadow-2xl hover:scale-105 active:scale-95"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          {/* Divider */}
          <div className="relative my-8 flex items-center">
            <div className="flex-1 border-t-2 border-border" />
            <span className="mx-4 text-sm font-bold text-muted-foreground bg-background px-2">
              or sign in with email
            </span>
            <div className="flex-1 border-t-2 border-border" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <Label htmlFor="email" className="text-sm font-bold">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="h-12 rounded-xl border-2 px-4 text-base"
              />
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-bold">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-sm font-bold text-primary hover:underline transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="h-12 rounded-xl border-2 px-4 text-base"
              />
            </div>
            <Button type="submit" size="xl" disabled={loading} className="mt-2 shadow-xl">
              {loading ? (
                <div className="h-6 w-6 animate-spin rounded-full border-3 border-white border-t-transparent" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-8 text-center text-base text-muted-foreground">
            {"Don't have an account? "}
            <Link
              href="/register"
              className="font-black text-primary hover:underline transition-colors"
            >
              Create one now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
