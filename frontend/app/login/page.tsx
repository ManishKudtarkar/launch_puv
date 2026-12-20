"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Squircle } from "@squircle-js/react";
import { motion } from "framer-motion";
import { ROLE_HOME } from "@/constants/navigation";
import { backendRoleToUiRole, useAuthStore } from "@/store/auth-store";
import { getApiErrorMessage } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);
  const authUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const initialized = useAuthStore((s) => s.initialized);
  const loginAsApiUser = useDemoStore((s) => s.loginAsApiUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] = useState<"regular" | "fresher">("regular");
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialized && authUser && accessToken) {
      const uiRole = backendRoleToUiRole(authUser);
      const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
      const redirectUrl = searchParams.get("redirect");
      if (redirectUrl && redirectUrl.startsWith("/")) {
        router.replace(redirectUrl);
        return;
      }
      router.replace(ROLE_HOME[uiRole] || "/student");
    }
  }, [initialized, authUser, accessToken, router]);

  // Show a session-expired toast when redirected here by the silent-refresh
  // failure handler in api-client.ts (adds ?session=expired to the URL).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");
    if (oauthError) {
      setError(oauthError);
      window.history.replaceState(null, "", window.location.pathname);
    }
    if (params.get("session") === "expired") {
      toast.warning("Your session has expired. Please log in again.", {
        id: "session-expired",
        duration: 6000,
      });
      // Remove the query param without adding a history entry so a page
      // refresh doesn't replay the toast.
      const cleanUrl = window.location.pathname;
      window.history.replaceState(null, "", cleanUrl);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const user = await login({ email, password });
      loginAsApiUser(user);

      const uiRole = backendRoleToUiRole(user);
      if (user.mustChangePassword && uiRole !== "super_admin") {
        router.push("/change-password");
        return;
      }

      const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
      const redirectUrl = searchParams.get("redirect");

      if (redirectUrl && redirectUrl.startsWith("/")) {
        let isAllowed = true;
        if (redirectUrl.startsWith("/super-admin") && uiRole !== "super_admin" && uiRole !== "platform_admin") {
          isAllowed = false;
        } else if (redirectUrl.startsWith("/admin") && uiRole === "student") {
          isAllowed = false;
        } else if (redirectUrl.startsWith("/platform-admin") && uiRole !== "platform_admin" && uiRole !== "super_admin") {
          isAllowed = false;
        }

        if (isAllowed) {
          router.push(redirectUrl);
          return;
        }
      }

      router.push(ROLE_HOME[uiRole]);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:p-4 lg:gap-4 w-full max-w-full overflow-x-hidden">
      {/* Back to home */}
      <Link href="/" className="fixed top-6 left-6 md:left-10 flex items-center gap-[7px] z-[201]">
        <div className="w-[7px] h-[7px] rounded-full bg-[var(--accent)] flex-shrink-0 shadow-[0_1px_4px_var(--shadow-lg)]" />
        <div className="text-[1.1rem] leading-none">
          <span className="font-extrabold text-[var(--col-primary)] tracking-[-0.02em] font-[family-name:var(--font-display)]">PU</span>
          <span className="font-normal text-[var(--col-secondary)] font-[family-name:var(--font-cursive)]">verse</span>
        </div>
      </Link>

      {/* Left Column: Login Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-20 lg:py-12">
        <motion.div
          initial={{ opacity: 0, x: -80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[400px] mx-auto"
        >
        <p className="flex items-center gap-[10px] text-[0.68rem] tracking-[0.22em] uppercase text-[var(--col-dim)] mb-4 font-[family-name:var(--font-mono)]">
          <span className="inline-block w-5 h-px bg-[var(--accent)] flex-shrink-0" />
          Welcome back
        </p>
        <h1 className="text-[clamp(1.8rem,4vw,2.8rem)] font-bold tracking-[-0.03em] leading-[1.1] text-[var(--col-primary)] mb-2 font-[family-name:var(--font-display)]">
          Login
          <span className="text-[var(--accent)] font-[family-name:var(--font-cursive)] font-normal text-[0.7em]"> .</span>
        </h1>
        <p className="text-[0.88rem] text-[var(--col-secondary)] leading-[1.6] mb-8 font-[family-name:var(--font-ui)]">
          Sign in with your Parul University account.
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Student Type Sliding Capsule Bar */}
          <div className="space-y-1.5">
            <span className="block text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
              Student Track
            </span>
            <div className="relative grid grid-cols-2 rounded-full bg-[#F0ECE4] p-1 border border-[#E7E2DA]">
              {(
                [
                  { id: "regular", label: "2nd Year Student" },
                  { id: "fresher", label: "1st Year Fresher" },
                ] as const
              ).map((option) => {
                const active = accountType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setAccountType(option.id)}
                    className={`relative z-10 py-2 px-3 rounded-full text-[0.76rem] font-semibold transition-colors duration-200 font-[family-name:var(--font-ui)] cursor-pointer ${
                      active ? "text-white" : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="loginAccountTypePill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#141413] shadow-xs -z-10"
                      />
                    )}
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
              Email
            </label>
            <Squircle cornerRadius={12} cornerSmoothing={1} className="w-full">
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={accountType === "regular" ? "you@paruluniversity.ac.in" : "you@gmail.com"}
                className="w-full h-11 px-4 text-[0.85rem] bg-[hsl(0_0%_96%_/_0.55)] border border-[hsl(0_0%_85%_/_0.5)] text-[var(--col-primary)] font-[family-name:var(--font-ui)] outline-none transition-all duration-200 focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_hsl(25_65%_45%_/_0.1)]"
                style={{ borderRadius: "inherit" }}
              />
            </Squircle>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
              Password
            </label>
            <Squircle cornerRadius={12} cornerSmoothing={1} className="relative w-full">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                className="w-full h-11 pl-4 pr-10 text-[0.85rem] bg-[hsl(0_0%_96%_/_0.55)] border border-[hsl(0_0%_85%_/_0.5)] text-[var(--col-primary)] font-[family-name:var(--font-ui)] outline-none transition-all duration-200 focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_hsl(25_65%_45%_/_0.1)]"
                style={{ borderRadius: "inherit" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--col-secondary)] hover:text-[var(--col-primary)] transition-colors duration-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </Squircle>
          </div>

          {/* Error message (left) & Forgot password (right) */}
          <div className="flex items-center justify-between gap-3 min-h-[20px]">
            <p className="text-[0.75rem] text-[var(--danger)] font-[family-name:var(--font-ui)] leading-snug">
              {error || ""}
            </p>
            <Link href="/forgot-password" className="text-[0.76rem] text-[var(--col-secondary)] hover:text-[var(--col-primary)] transition-colors duration-200 font-[family-name:var(--font-ui)] whitespace-nowrap flex-shrink-0">
              Forgot password?
            </Link>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-full px-5 py-3 text-[0.85rem] font-semibold tracking-[0.04em] bg-[var(--col-primary)] text-[var(--bg)] transition-all duration-300 hover:opacity-85 disabled:opacity-60 font-[family-name:var(--font-display)] cursor-pointer"
            style={{ boxShadow: "0 2px 16px var(--shadow-lg)" }}
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--line-soft)]" />
          <span className="text-[0.66rem] uppercase tracking-[0.16em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
            Or continue with Google
          </span>
          <div className="h-px flex-1 bg-[var(--line-soft)]" />
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api"}/auth/google/start?flow=login&accountType=${accountType}`}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[#E7E2DA] bg-white px-5 py-3 text-[0.82rem] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors font-[family-name:var(--font-ui)] shadow-xs"
          >
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </a>
        </div>

        <p className="mt-6 text-center text-[0.8rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[var(--accent)] hover:text-[var(--accent-dark)] font-medium transition-colors duration-200">
            Register
          </Link>
        </p>
        </motion.div>
      </div>

      {/* Right Column: Dark Campus Portal Card (desktop only) */}
      <motion.div
        initial={{ x: "-100%" }}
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
          <h2 className="text-[40px] font-extrabold tracking-tight leading-[1.12] font-[family-name:var(--font-display)]">
            Welcome back to{" "}
            <span className="block">
              your <span className="italic font-normal text-[#C2592B] font-[family-name:var(--font-cursive)]">campus.</span>
            </span>
          </h2>
          <p className="text-[14px] leading-relaxed text-white/60 font-[family-name:var(--font-ui)]">
            Sign in to access your upcoming campus events, student clubs, and digital QR passes.
          </p>
        </div>

        <div />
      </motion.div>
    </div>
  );
}
