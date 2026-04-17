"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ROLE_ROUTES } from "@/lib/constants";
import { Brain, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// Decode JWT payload (base64url) without a library.
// Signature verification is the backend's responsibility.
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

const ERROR_MESSAGES: Record<string, string> = {
  email_not_verified:
    "Your Google account email is not verified. Please verify it and try again.",
  oauth_failed:
    "Google sign-in failed. Please try again or use email/password.",
  invalid_token: "The authentication token is invalid. Please try again.",
};

// Inner component — must be inside <Suspense> because it calls useSearchParams()
function OAuthSuccessInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginUser } = useAuth();

  const processed = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const error = searchParams.get("error");
    if (error) {
      setErrorMsg(ERROR_MESSAGES[error] ?? ERROR_MESSAGES.oauth_failed);
      return;
    }

    const token = searchParams.get("token");
    if (!token) {
      setErrorMsg(ERROR_MESSAGES.invalid_token);
      return;
    }

    // Decode payload to extract email + roles without an extra API round-trip
    const payload = decodeJwtPayload(token);
    if (!payload || typeof payload.sub !== "string") {
      setErrorMsg(ERROR_MESSAGES.invalid_token);
      return;
    }

    const email = payload.sub as string;
    const rolesCsv = (payload.roles as string) ?? "";
    const roles = rolesCsv
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);

    // Hydrate auth context exactly like a normal email/password login
    loginUser({ token, email, roles });

    const primary = roles.includes("ADMIN")
      ? "ADMIN"
      : roles.includes("TEACHER")
        ? "TEACHER"
        : "STUDENT";

    router.replace(ROLE_ROUTES[primary as keyof typeof ROLE_ROUTES]);
  }, [searchParams, loginUser, router]);

  if (errorMsg) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
            <XCircle className="h-10 w-10 text-destructive" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Sign-in Failed
          </h1>
          <p className="mt-3 text-muted-foreground">{errorMsg}</p>
          <Button asChild className="mt-8" size="lg">
            <Link href="/login">Back to Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary shadow-lg">
          <Brain className="h-8 w-8 text-primary-foreground" />
        </div>
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-muted-foreground">
          Signing you in…
        </p>
      </div>
    </div>
  );
}

// Suspense wrapper required by Next.js App Router for useSearchParams()
export default function OAuthSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      <OAuthSuccessInner />
    </Suspense>
  );
}
