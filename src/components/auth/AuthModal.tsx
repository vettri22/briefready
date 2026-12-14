"use client";

import { useState } from "react";
import { Loader2, LogIn, MailCheck, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase authentication is not configured in this environment.");
      return;
    }

    setLoading(true);
    setError(null);
    setInfoMessage(null);

    try {
      if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        onAuthenticated();
        onClose();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          onAuthenticated();
          onClose();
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#090e1f] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
              Cloud Sync &amp; Review Links
            </span>
            <h2
              id="auth-modal-title"
              className="mt-1 text-lg font-semibold text-slate-100"
            >
              {mode === "signin"
                ? "Sign in to BriefReady"
                : "Create BriefReady Account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-400">
          Guest mode works locally without an account. Sign in to sync projects
          to Supabase and create shareable Client Review links.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-300"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@agency.com"
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-300"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400/70 focus:outline-none"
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
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span>
              {mode === "signin" ? "Sign In" : "Create Account"}
            </span>
          </button>
        </form>

        <div className="mt-4 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.05] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
              Judge / Demo Credentials
            </span>
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setEmail("demo@briefready.app");
                setPassword("BriefReadyDemo2026!");
                setError(null);
              }}
              className="rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              Fill Demo Credentials
            </button>
          </div>
          <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-300">
            <div>Email: demo@briefready.app</div>
            <div>Password: BriefReadyDemo2026!</div>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-800 pt-3 text-center text-xs text-slate-400">
          {mode === "signin" ? (
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className="text-cyan-300 hover:underline"
            >
              Need an account? Create one
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className="text-cyan-300 hover:underline"
            >
              Already have an account? Sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
