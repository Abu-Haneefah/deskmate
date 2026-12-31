"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Defense-in-depth auth gate inside CustomerShell so unauthenticated users
 * never see protected /app dashboard UI even during client-side navigations.
 */
export function CustomerAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [status, setStatus] = useState<"checking" | "authorized">("checking");

  useEffect(() => {
    let active = true;

    const redirectToLogin = () => {
      const next = pathname && pathname.startsWith("/app") ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    };

    async function verify() {
      if (!isSupabaseConfigured()) {
        if (active) redirectToLogin();
        return;
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          if (active) redirectToLogin();
          return;
        }

        if (active) setStatus("authorized");
      } catch {
        if (active) redirectToLogin();
      }
    }

    void verify();

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = createSupabaseBrowserClient();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user && active) {
        setStatus("checking");
        redirectToLogin();
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [router, pathname]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory text-ink gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-outline-variant bg-surface-lowest text-copper shadow-sm">
          <Lock className="h-5 w-5 animate-pulse" />
        </div>
        <p className="font-serif text-2xl font-medium">
          Checking your workspace session…
        </p>
        <p className="text-xs text-slate">
          Redirecting to sign in if you aren&apos;t logged in
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
