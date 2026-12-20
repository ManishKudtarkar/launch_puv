"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { useAuthStore, backendRoleToUiRole } from "@/store/auth-store";
import { useDemoStore } from "@/store/demo-store";
import { ROLE_HOME } from "@/constants/navigation";

export default function GoogleOAuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.auth
      .googleExchange()
      .then((res) => {
        if (!active) return;
        const uiRole = useAuthStore.getState().setSession(res);
        router.replace(ROLE_HOME[uiRole] || "/student");
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-[var(--bg)] text-[var(--col-primary)]">
      <div className="max-w-md w-full rounded-2xl border border-[var(--line-soft)] bg-white p-8 text-center space-y-4">
        {error ? (
          <>
            <h1 className="text-xl font-bold font-[family-name:var(--font-display)]">Sign-in Failed</h1>
            <p className="text-sm text-[var(--danger)]">{error}</p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[var(--col-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Back to Login
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
            <h1 className="text-lg font-semibold font-[family-name:var(--font-display)]">Completing Google Sign-in...</h1>
            <p className="text-sm text-[var(--col-secondary)]">Please wait while we verify your PUVerse session.</p>
          </>
        )}
      </div>
    </div>
  );
}
