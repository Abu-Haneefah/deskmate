"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { PenUnderline } from "@/components/motion/PenUnderline";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BRAND } from "@/config/brand";
import { MOTION } from "@/config/motion";

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("deskmateinc@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase environment variables are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      );
      setSubmitting(false);
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        setError(signInError?.message ?? "Invalid email or password.");
        setSubmitting(false);
        return;
      }

      // Verify the authenticated user is listed in public.admins
      const { data: adminRow, error: adminError } = await supabase
        .from("admins")
        .select("user_id, role")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (adminError) {
        await supabase.auth.signOut();
        const message = `Admin check error: ${adminError.message}`;
        setError(message);
        toast({
          title: "Database permission error",
          description: adminError.message,
          variant: "error",
        });
        setSubmitting(false);
        return;
      }

      if (!adminRow) {
        await supabase.auth.signOut();
        const message = `Signed in as ${data.user.email}, but user ID ${data.user.id} is not in public.admins.`;
        setError(message);
        toast({
          title: "Not authorized as Super Admin",
          description: "Promote this user ID inside public.admins first.",
          variant: "error",
        });
        setSubmitting(false);
        return;
      }

      toast({
        title: "Welcome back",
        description: "Super Admin session verified. Opening console.",
        variant: "copper",
      });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-12">
      {/* Left Brand Anchor Panel — Deep Ink */}
      <aside className="relative flex flex-col justify-between bg-deep-ink px-8 py-10 text-ivory lg:col-span-5 lg:px-12 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="focus-visible:outline-none">
            <DeskmateLogo variant="light" animated size="md" />
          </Link>
          <span className="rounded-full border border-light-copper/40 bg-copper/10 px-3 py-1 text-[11px] font-semibold tracking-[0.04em] text-light-copper">
            Admin Console
          </span>
        </div>

        <motion.div
          className="my-14 space-y-6 lg:my-0"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: MOTION.duration.editorial,
            ease: MOTION.ease.paper,
          }}
        >
          <h1 className="font-serif text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] text-ivory sm:text-[50px]">
            Quietly{" "}
            <PenUnderline color="light-copper" delay={0.3}>
              <span className="italic font-normal text-light-copper">
                refined
              </span>
            </PenUnderline>
            <br />
            supply control.
          </h1>

          <p className="max-w-sm text-sm leading-relaxed text-ivory/70">
            Manage stock levels, record WhatsApp-confirmed sales, issue branded
            receipts, and monitor margins across Lagos schools and offices.
          </p>

          <div className="border-t border-white/10 pt-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-light-copper">
                  Access policy
                </p>
                <p className="text-xs leading-relaxed text-ivory/65">
                  Verified owner IDs only. No public sign-up.
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-light-copper">
                  Audit trail
                </p>
                <p className="text-xs leading-relaxed text-ivory/65">
                  Every stock &amp; receipt action is logged.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 text-xs text-ivory/50">
          <span>{BRAND.legalName} · Lagos</span>
          <span className="tabular-nums">{BRAND.version}</span>
        </div>
      </aside>

      {/* Right Sign-In Panel — Ivory */}
      <main className="paper-surface flex flex-col items-center justify-center px-6 py-12 lg:col-span-7 lg:px-16">
        <motion.div
          className="w-full max-w-[440px]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: MOTION.duration.editorial,
            delay: 0.1,
            ease: MOTION.ease.paper,
          }}
        >
          <div className="space-y-1.5">
            <h2 className="font-serif text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              Sign in to Super Admin
            </h2>
            <p className="text-sm text-on-surface-variant">
              Enter your authorized owner credentials to open the operations
              dashboard.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-7 rounded-2xl border border-outline-variant bg-surface-lowest p-7 shadow-[0_12px_36px_-20px_rgba(23,21,59,0.16)] sm:p-8"
          >
            <div className="space-y-5">
              {error && (
                <div className="flex items-start gap-2 rounded-[10px] border border-error/25 bg-error-container px-3.5 py-2.5 text-xs text-on-error-container">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-graphite"
                >
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3.5 text-sm text-graphite outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-copper/20"
                  placeholder="deskmateinc@gmail.com"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-graphite"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-3.5 pr-10 text-sm text-graphite outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-copper/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate transition-colors hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-on-surface-variant cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-outline-variant accent-ink"
                />
                <span>Keep this admin session active for 12 hours</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-sm font-semibold text-white transition-all hover:bg-deep-ink disabled:opacity-70 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Lock className="h-4 w-4 animate-pulse" />
                    Verifying owner access...
                  </>
                ) : (
                  <>
                    <span>Sign in to admin</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs text-slate">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium text-on-surface-variant transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to storefront
            </Link>
            <span>Supabase Auth · RLS Protected</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
