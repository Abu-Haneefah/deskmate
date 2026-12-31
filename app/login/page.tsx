"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Eye,
  EyeOff,
  Lock,
  ReceiptText,
} from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { PenUnderline } from "@/components/motion/PenUnderline";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BRAND } from "@/config/brand";
import { MOTION } from "@/config/motion";

export default function CustomerLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (!isSupabaseConfigured()) {
      toast({
        title: "Authentication unavailable",
        description: "Supabase environment variables are not configured.",
        variant: "error",
      });
      setSubmitting(false);
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        toast({
          title: "Sign in failed",
          description: error.message,
          variant: "error",
        });
        setSubmitting(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const safeNext =
        nextParam && nextParam.startsWith("/app") ? nextParam : "/app";

      toast({
        title: "Signed in",
        description: "Opening your supply ledger.",
        variant: "copper",
      });
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      toast({
        title: "Sign in error",
        description: err instanceof Error ? err.message : "Unable to sign in.",
        variant: "error",
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-12">
      {/* Left Brand Anchor Panel — Deep Ink */}
      <aside className="flex flex-col justify-between bg-deep-ink px-8 py-10 text-ivory lg:col-span-5 lg:px-12 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="focus-visible:outline-none">
            <DeskmateLogo variant="light" animated size="md" />
          </Link>
          <span className="rounded-full border border-light-copper/40 bg-copper/10 px-3 py-1 text-[11px] font-semibold tracking-[0.04em] text-light-copper">
            Customer Portal
          </span>
        </div>

        <motion.div
          className="my-14 space-y-6 lg:my-0"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION.duration.editorial, ease: MOTION.ease.paper }}
        >
          <h1 className="font-serif text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] text-ivory sm:text-[50px]">
            Your supplies,{" "}
            <PenUnderline color="light-copper" delay={0.3}>
              <span className="italic font-normal text-light-copper">
                quietly
              </span>
            </PenUnderline>
            <br />
            accounted for.
          </h1>

          <p className="max-w-sm text-sm leading-relaxed text-ivory/70">
            Sign in to monitor classroom and office stock levels, log daily
            usage, and reorder in one tap on WhatsApp before items run out.
          </p>

          <ul className="space-y-3 border-t border-white/10 pt-6 text-xs text-ivory/75">
            <li className="flex items-center gap-2.5">
              <BellRing className="h-4 w-4 shrink-0 text-light-copper" />
              <span>Low-stock alerts in-app and via daily email digest</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ReceiptText className="h-4 w-4 shrink-0 text-light-copper" />
              <span>Deskmate purchases sync to your inventory automatically</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 shrink-0 text-light-copper" />
              <span>Private to your organization with full sharing controls</span>
            </li>
          </ul>
        </motion.div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 text-xs text-ivory/50">
          <span>{BRAND.legalName} · Lagos</span>
          <span>Schools · Offices · Homes</span>
        </div>
      </aside>

      {/* Right Sign-In Form — Ivory */}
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
              Sign in to your account
            </h2>
            <p className="text-sm text-on-surface-variant">
              Access your organization&apos;s inventory, spending reports, and
              receipts.
            </p>
          </div>

          <div className="mt-7 rounded-2xl border border-outline-variant bg-surface-lowest p-7 shadow-[0_12px_36px_-20px_rgba(23,21,59,0.16)] sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="cust-email"
                    className="block text-xs font-semibold text-graphite"
                  >
                    Work or school email
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="bursar@coronaschools.org"
                    className="mt-1.5 h-11 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3.5 text-sm text-graphite outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-copper/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="cust-password"
                      className="block text-xs font-semibold text-graphite"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      className="text-xs font-medium text-copper transition-colors hover:text-secondary cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="cust-password"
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
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate hover:text-ink cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-sm font-semibold text-white transition-colors hover:bg-deep-ink disabled:opacity-70 cursor-pointer"
                >
                  <span>{submitting ? "Signing in..." : "Sign in to dashboard"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="pt-1 text-center text-xs text-slate">
                  New to Deskmate?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-ink hover:text-copper"
                  >
                    Create an account
                  </Link>
                </p>
              </form>
          </div>

          <div className="mt-5 flex items-center justify-between text-xs text-slate">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium text-on-surface-variant transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to storefront
            </Link>
            <span>No credit card required</span>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
