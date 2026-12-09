"use client";

import Link from "next/link";
import { Squircle } from "@squircle-js/react";
import { useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";

const MIN_PW = 8;
const fieldShell =
  "w-full flex items-center bg-[hsl(0_0%_96%_/_0.55)] border border-[hsl(0_0%_85%_/_0.5)] pr-[5px] py-[5px] transition-all duration-200 focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_hsl(25_65%_45%_/_0.1)]";
const inputBase =
  "flex-1 min-w-0 h-10 px-4 text-[0.85rem] bg-transparent text-[var(--col-primary)] font-[family-name:var(--font-ui)] outline-none";
const labelClass =
  "block text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[var(--col-secondary)] font-[family-name:var(--font-mono)]";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const hasMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const tooShort = newPassword.length > 0 && newPassword.length < MIN_PW;
  const canSubmit =
    email.trim().length > 0 &&
    newPassword.length >= MIN_PW &&
    confirmPassword.length >= MIN_PW &&
    newPassword === confirmPassword &&
    !loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }
    if (newPassword.length < MIN_PW) {
      setErrorMsg(`Password must be at least ${MIN_PW} characters long.`);
      return;
    }

    setLoading(true);
    try {
      const res = await api.auth.directResetPassword({
        email: email.trim(),
        newPassword,
        confirmPassword,
      });
      setSuccessMsg(res.message || "Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center w-full max-w-full overflow-x-hidden">
      {/* Blob background matching /login and /register */}
      <div className="blob-container">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      {/* Back to home */}
      <Link
        href="/"
        className="fixed top-6 left-6 md:left-12 flex items-center gap-[7px] z-[201]"
      >
        <div className="w-[7px] h-[7px] rounded-full bg-[var(--accent)] flex-shrink-0" />
        <div className="text-[1.1rem] leading-none">
          <span className="font-extrabold text-[var(--col-primary)] tracking-[-0.02em] font-[family-name:var(--font-display)]">PU</span>
          <span className="font-normal text-[var(--col-secondary)] font-[family-name:var(--font-cursive)]">verse</span>
        </div>
      </Link>

      {/* High-z-index Notification Toast */}
      {(successMsg || errorMsg) && (
        <div
          className={`fixed top-5 right-6 z-[100] max-w-sm rounded-2xl border px-4 py-3 shadow-xl flex items-start gap-2.5 text-[0.78rem] font-medium font-[family-name:var(--font-ui)] ${
            successMsg
              ? "bg-white border-emerald-200 text-emerald-700"
              : "bg-white border-red-200 text-red-700"
          }`}
        >
          {successMsg ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-600" />
          )}
          <div>
            <p>{successMsg || errorMsg}</p>
            {successMsg && (
              <Link href="/login" className="mt-1 inline-block text-[0.74rem] font-semibold text-[var(--accent)] underline">
                Go to Login →
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="relative z-10 w-full max-w-[420px] mx-auto px-6 py-20">
        <p className="flex items-center gap-[10px] text-[0.68rem] tracking-[0.22em] uppercase text-[var(--col-dim)] mb-4 font-[family-name:var(--font-mono)]">
          <span className="inline-block w-5 h-px bg-[var(--accent)] flex-shrink-0" />
          Account Recovery
        </p>
        <h1 className="text-[clamp(1.8rem,4vw,2.6rem)] font-bold tracking-[-0.03em] leading-[1.1] text-[var(--col-primary)] mb-2 font-[family-name:var(--font-display)]">
          Reset Password
          <span className="text-[var(--accent)] font-[family-name:var(--font-cursive)] font-normal text-[0.7em]"> .</span>
        </h1>
        <p className="text-[0.88rem] text-[var(--col-secondary)] leading-[1.6] mb-8 font-[family-name:var(--font-ui)]">
          Enter your registered email and choose a new password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className={labelClass}>Email</label>
            <Squircle cornerRadius={14} cornerSmoothing={1} className={fieldShell}>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@paruluniversity.ac.in"
                className={inputBase}
              />
            </Squircle>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-new-password" className={labelClass}>New Password</label>
            <Squircle cornerRadius={14} cornerSmoothing={1} className={fieldShell}>
              <input
                id="reset-new-password"
                type={showNewPw ? "text" : "password"}
                required
                minLength={MIN_PW}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className={inputBase}
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                className="p-2 text-[var(--col-dim)] hover:text-[var(--col-primary)] cursor-pointer"
                tabIndex={-1}
              >
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </Squircle>
            {tooShort && (
              <p className="text-[0.74rem] text-[var(--accent)] font-[family-name:var(--font-ui)]">
                Password must be at least {MIN_PW} characters.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className={labelClass}>Confirm Password</label>
            <Squircle
              cornerRadius={14}
              cornerSmoothing={1}
              className={`${fieldShell} ${hasMismatch ? "!border-red-400" : ""}`}
            >
              <input
                id="reset-confirm-password"
                type={showConfirmPw ? "text" : "password"}
                required
                minLength={MIN_PW}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={inputBase}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                className="p-2 text-[var(--col-dim)] hover:text-[var(--col-primary)] cursor-pointer"
                tabIndex={-1}
              >
                {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </Squircle>
            {hasMismatch && (
              <p className="text-[0.74rem] font-medium text-red-600 font-[family-name:var(--font-ui)]">
                New password and confirm password do not match.
              </p>
            )}
          </div>

          <div className="pt-2">
            <Squircle
              cornerRadius={16}
              cornerSmoothing={1}
              className="group w-full inline-flex items-center justify-center gap-[10px] text-[0.8rem] font-medium tracking-[0.04em] px-5 py-[11px] bg-[var(--col-primary)] text-[var(--bg)] transition-all duration-300 hover:opacity-85 disabled:opacity-50 font-[family-name:var(--font-display)] cursor-pointer"
              style={{ boxShadow: "0 2px 16px var(--shadow-lg)" }}
              asChild
            >
              <button type="submit" disabled={!canSubmit}>
                {loading ? "Updating Password..." : "Update Password"}
                <Squircle cornerRadius={10} cornerSmoothing={1} className="w-[26px] h-[26px] border border-white/70 flex items-center justify-center flex-shrink-0">
                  <svg viewBox="0 0 24 24" className="w-[10px] h-[10px] stroke-current fill-none stroke-2 transition-transform duration-300 -rotate-45 group-hover:rotate-0" strokeLinecap="round">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </Squircle>
              </button>
            </Squircle>
          </div>
        </form>

        <p className="mt-6 text-center text-[0.8rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
          Remembered your password?{" "}
          <Link href="/login" className="text-[var(--accent)] font-medium hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
