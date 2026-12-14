"use client";

import { useState } from "react";
import {
  ArrowRight,
  HardDrive,
  Loader2,
  LogIn,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface LoginGateProps {
  onAuthenticated: (email: string) => void;
  onContinueAsGuest: () => void;
}

export function LoginGate({
  onAuthenticated,
  onContinueAsGuest,
}: LoginGateProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured in this environment.");
      return;
    }

    setLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      if (mode === "signin") {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        if (data.user?.email) {
          onAuthenticated(data.user.email);
        }
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session && data.user?.email) {
          onAuthenticated(data.user.email);
        } else {
          setInfoMessage(
            "Check your email to confirm your account, then sign in."
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSignIn() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured in this environment.");
      return;
    }

    setDemoLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword(
        {
          email: "demo@briefready.app",
          password: "BriefReadyDemo2026!",
        }
      );
      if (signInErr) {
        setError(signInErr.message);
        return;
      }
      if (data.user?.email) {
        onAuthenticated(data.user.email);
      }
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div className="mb-6 flex justify-center">
          <BrandLogo showTagline />
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#090e1f]/95 p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
              {mode === "signin" ? "Workspace Sign In" : "Create Account"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              Evidence-First AI
            </span>
          </div>

          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-50">
            {mode === "signin"
              ? "Evidence-First Project Intelligence"
              : "Create your BriefReady account"}
          </h1>
          <p className="mt-1.5 text-xs font-medium text-cyan-300">
            Know what was said. Discover what is missing. Agree before you
            build.
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Turn client requests into evidence-backed project briefs. Understand
            what was specified, identify what needs clarification, and get
            client approval before work begins.
          </p>

          {/* Visible Demo Credentials & 1-Click Demo Sign In */}
          <div className="mt-5 rounded-xl border border-cyan-500/35 bg-gradient-to-br from-cyan-500/[0.08] via-violet-500/[0.05] to-transparent p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                Quick Demo Access
              </span>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setEmail("demo@briefready.app");
                  setPassword("BriefReadyDemo2026!");
                  setError(null);
                }}
                className="text-[11px] font-medium text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded"
              >
                Fill fields
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1 rounded-lg border border-slate-800/90 bg-[#050814]/85 px-3 py-2 font-mono text-[11px] text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-200">demo@briefready.app</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Password</span>
                <span className="text-slate-200">BriefReadyDemo2026!</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemoSignIn}
              disabled={demoLoading || loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-semibold text-emerald-100 shadow-sm transition-all hover:bg-emerald-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 disabled:opacity-60"
            >
              {demoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              <span>Demo Sign In (1-Click)</span>
            </button>
          </div>

          <div className="my-5 flex items-center gap-3 text-[11px] text-slate-500">
            <div className="h-px flex-1 bg-slate-800" />
            <span>or sign in with email</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-slate-300"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-400">
                {error}
              </p>
            )}

            {infoMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{infoMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
            </button>
          </form>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-800/80 pt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="text-xs text-cyan-300 hover:underline"
            >
              {mode === "signin"
                ? "Need an account? Create one"
                : "Already have an account? Sign in"}
            </button>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200"
            >
              <HardDrive className="h-3.5 w-3.5 text-slate-400" />
              Continue in Guest Local Mode
            </button>
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-slate-600">
        BriefReady &middot; Evidence-based scoping for product, agency &amp;
        engineering teams.
      </footer>
    </div>
  );
}
