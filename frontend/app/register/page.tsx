"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Squircle } from "@squircle-js/react";
import { motion } from "framer-motion";
import { Suspense, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { useAuthStore, backendRoleToUiRole } from "@/store/auth-store";
import { ROLE_HOME } from "@/constants/navigation";
import { Lock } from "lucide-react";

const fieldShell =
  "w-full flex items-center bg-[#F5F0E8]/65 border border-[#E7E2DA] pr-[5px] py-[5px] transition-all duration-200 focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_hsl(25_65%_45%_/_0.1)]";
const inputBase =
  "flex-1 min-w-0 h-10 px-4 text-[0.85rem] bg-transparent text-[#1C1917] font-[family-name:var(--font-ui)] outline-none";
const labelClass =
  "block text-[0.62rem] font-bold uppercase tracking-[0.18em] text-[#57534E] font-[family-name:var(--font-mono)]";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCompleteStep = searchParams.get("step") === "complete";
  const urlError = searchParams.get("error") || "";
  const authUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    if (!isCompleteStep && initialized && authUser && accessToken) {
      const uiRole = backendRoleToUiRole(authUser);
      const redirectUrl = searchParams.get("redirect");
      if (redirectUrl && redirectUrl.startsWith("/")) {
        router.replace(redirectUrl);
        return;
      }
      router.replace(ROLE_HOME[uiRole] || "/student");
    }
  }, [isCompleteStep, initialized, authUser, accessToken, router, searchParams]);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

  const [onboardingLoading, setOnboardingLoading] = useState(isCompleteStep);
  const [accountType, setAccountType] = useState<"regular" | "fresher">("regular");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [department, setDepartment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(urlError);

  useEffect(() => {
    if (!isCompleteStep) return;
    let active = true;
    setOnboardingLoading(true);
    setError("");
    api.auth
      .googleOnboardingSession()
      .then((session) => {
        if (!active) return;
        setEmail(session.email);
        setFullName(session.fullName || "");
        setAccountType(session.accountType);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!active) return;
        setOnboardingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isCompleteStep]);

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.auth.googleCompleteRegistration({
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        department: department.trim() || undefined,
      });
      const uiRole = useAuthStore.getState().setSession(res);
      router.replace(ROLE_HOME[uiRole] || "/student");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:p-4 lg:gap-4 w-full max-w-full overflow-x-hidden">
      {/* Left Column: Dark Campus Portal Card (slides in from right when coming from Login) */}
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: "0%" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col justify-between rounded-[28px] bg-[#141413] text-white p-10 relative overflow-hidden z-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 80% 18%, rgba(194, 89, 43, 0.22) 0%, transparent 45%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 40px 40px, 40px 40px",
        }}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85 font-[family-name:var(--font-mono)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C2592B]" />
            PARUL UNIVERSITY
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 font-[family-name:var(--font-mono)]">
            CAMPUS PORTAL
          </span>
        </div>

        <div className="my-auto max-w-md space-y-4">
          {isCompleteStep ? (
            <>
              <h2 className="text-[40px] font-extrabold tracking-tight leading-[1.12] font-[family-name:var(--font-display)]">
                Your campus{" "}
                <span className="block">
                  universe, <span className="italic font-normal text-[#C2592B] font-[family-name:var(--font-cursive)]">unified.</span>
                </span>
              </h2>
              <p className="text-[14px] leading-relaxed text-white/60 font-[family-name:var(--font-ui)]">
                Discover upcoming campus events, connect with student clubs, and access your digital QR passes — all in one seamless space.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-[40px] font-extrabold tracking-tight leading-[1.12] font-[family-name:var(--font-display)]">
                Start your campus{" "}
                <span className="block">
                  <span className="italic font-normal text-[#C2592B] font-[family-name:var(--font-cursive)]">journey.</span>
                </span>
              </h2>
              <p className="text-[14px] leading-relaxed text-white/60 font-[family-name:var(--font-ui)]">
                Create your student profile to unlock campus events, join student clubs, and get instant digital passes for every workshop and fest.
              </p>
            </>
          )}
        </div>

        <div />
      </motion.div>

      {/* Right Column: Register Form */}
      <div className="flex-1 flex flex-col justify-center px-6 py-16 lg:py-12 relative">
        <Link
          href="/"
          className="fixed lg:absolute top-6 left-6 lg:left-10 flex items-center gap-[7px] z-[201]"
        >
          <div className="w-[7px] h-[7px] rounded-full bg-[var(--accent)] flex-shrink-0" />
          <div className="text-[1.1rem] leading-none">
            <span className="font-extrabold text-[var(--col-primary)] tracking-[-0.02em] font-[family-name:var(--font-display)]">PU</span>
            <span className="font-normal text-[var(--col-secondary)] font-[family-name:var(--font-cursive)]">verse</span>
          </div>
        </Link>

        <motion.div
          initial={{ opacity: 0, x: 80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[400px] mx-auto pt-8 lg:pt-0"
        >
          <p className="flex items-center gap-[10px] text-[0.68rem] tracking-[0.22em] uppercase text-[#78716C] mb-3 font-[family-name:var(--font-mono)]">
            <span className="inline-block w-5 h-px bg-[var(--accent)] flex-shrink-0" />
            {isCompleteStep ? "Step 2 of 2 · Complete Profile" : "Step 1 of 2 · Verify with Google"}
          </p>
          <h1 className="text-[clamp(1.8rem,4vw,2.6rem)] font-bold tracking-[-0.03em] leading-[1.1] text-[#1C1917] mb-2 font-[family-name:var(--font-display)]">
            Register
            <span className="text-[var(--accent)] font-[family-name:var(--font-cursive)] font-normal text-[0.7em]"> .</span>
          </h1>
          <p className="text-[0.86rem] text-[#57534E] leading-[1.6] mb-6 font-[family-name:var(--font-ui)]">
            {isCompleteStep
              ? "Confirm your name and university identifier to finish creating your account."
              : "Choose your student track and continue with Google to verify your email."}
          </p>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.8rem] text-red-700 font-[family-name:var(--font-ui)]">
              {error}
            </div>
          )}

          {!isCompleteStep ? (
            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-4">
              <div className="space-y-2.5">
                <div>
                  <h2 className="text-[0.9rem] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
                    2nd Year / Regular Student
                  </h2>
                  <p className="text-[0.74rem] text-[#78716C]">
                    Requires your @paruluniversity.ac.in Google account.
                  </p>
                </div>
                <a
                  href={`${apiBase}/auth/google/start?flow=register&accountType=regular`}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-[#141413] px-4 py-2.5 text-[0.8rem] font-semibold text-white hover:opacity-90 transition-opacity font-[family-name:var(--font-display)]"
                >
                  <GoogleIcon />
                  Continue with Google
                </a>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E7E2DA]" />
                <span className="text-[0.62rem] uppercase tracking-[0.16em] text-[#78716C] font-[family-name:var(--font-mono)]">
                  OR
                </span>
                <div className="h-px flex-1 bg-[#E7E2DA]" />
              </div>

              <div className="space-y-2.5">
                <div>
                  <h2 className="text-[0.9rem] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
                    1st Year Fresher
                  </h2>
                  <p className="text-[0.74rem] text-[#78716C]">
                    Use your personal Google account (non-university email).
                  </p>
                </div>
                <a
                  href={`${apiBase}/auth/google/start?flow=register&accountType=fresher`}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[#E7E2DA] bg-white px-4 py-2.5 text-[0.8rem] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors font-[family-name:var(--font-display)]"
                >
                  <GoogleIcon />
                  Continue with Google
                </a>
              </div>
            </div>
          ) : onboardingLoading ? (
            <div className="py-12 text-center text-[0.85rem] text-[#57534E]">
              Loading your verified Google profile...
            </div>
          ) : (
            <form onSubmit={handleComplete} className="space-y-4">
              <div className="space-y-1.5">
                <label className={labelClass}>Verified Google Email</label>
                <Squircle cornerRadius={14} cornerSmoothing={1} className={`${fieldShell} opacity-80`}>
                  <input
                    type="email"
                    value={email}
                    readOnly
                    disabled
                    className={`${inputBase} cursor-not-allowed`}
                  />
                  <Lock className="w-4 h-4 mr-3 text-[#78716C] flex-shrink-0" />
                </Squircle>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fullName" className={labelClass}>Full Name</label>
                <Squircle cornerRadius={14} cornerSmoothing={1} className={fieldShell}>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className={inputBase}
                  />
                </Squircle>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="identifier" className={labelClass}>
                  {accountType === "regular" ? "Enrollment Number (10+ digits)" : "UG Number (e.g. 26UG123456)"}
                </label>
                <Squircle cornerRadius={14} cornerSmoothing={1} className={fieldShell}>
                  <input
                    id="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={accountType === "regular" ? "2203031050001" : "26UG123456"}
                    className={inputBase}
                  />
                </Squircle>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="department" className={labelClass}>Department (Optional)</label>
                <Squircle cornerRadius={14} cornerSmoothing={1} className={fieldShell}>
                  <input
                    id="department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science & Engineering"
                    className={inputBase}
                  />
                </Squircle>
              </div>

              <Squircle
                cornerRadius={18}
                cornerSmoothing={1}
                className="group w-full inline-flex items-center justify-center gap-[10px] text-[0.82rem] font-medium tracking-[0.04em] px-5 py-[12px] bg-[#141413] text-white transition-all duration-300 hover:opacity-85 disabled:opacity-50 font-[family-name:var(--font-display)] cursor-pointer"
                asChild
              >
                <button type="submit" disabled={submitting || !email}>
                  {submitting ? "Completing Registration..." : "Complete Registration"}
                </button>
              </Squircle>
            </form>
          )}

          <p className="mt-6 text-center text-[0.8rem] text-[#57534E] font-[family-name:var(--font-ui)]">
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--accent)] font-medium hover:underline">
              Login
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
