"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Defense-in-depth auth gate inside AdminShell so unauthenticated users
 * never see protected admin UI even during client-side navigations.
 */
export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "authorized">("checking");

  useEffect(() => {
    let active = true;

    async function verify() {
      if (!isSupabaseConfigured()) {
        router.replace("/admin/login");
        return;
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          if (active) router.replace("/admin/login");
          return;
        }

        const { data: adminRow } = await supabase
          .from("admins")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!adminRow) {
          await supabase.auth.signOut();
          if (active) router.replace("/admin/login?error=not_admin");
          return;
        }

        if (active) setStatus("authorized");
      } catch {
        if (active) router.replace("/admin/login");
      }
    }

    void verify();

    return () => {
      active = false;
    };
  }, [router]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory text-ink gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-outline-variant bg-surface-lowest text-copper shadow-sm">
          <Lock className="h-5 w-5 animate-pulse" />
        </div>
        <p className="font-serif text-2xl font-medium">
          Verifying admin access…
        </p>
        <p className="text-xs text-slate">
          Checking Supabase session &amp; owner permissions
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
