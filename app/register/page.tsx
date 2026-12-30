"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  User,
} from "lucide-react";
import { DeskmateLogo } from "@/components/shared/DeskmateLogo";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BRAND } from "@/config/brand";
import { MOTION } from "@/config/motion";
import { cn } from "@/lib/utils";
import type { AccountType } from "@/types/database";

const ACCOUNT_TYPES: Array<{
  key: AccountType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "school", label: "School", icon: GraduationCap },
  { key: "office", label: "Office", icon: Building2 },
  { key: "individual", label: "Individual", icon: User },
];

export default function RegisterPage() {
  const { toast } = useToast();
  const [accountType, setAccountType] = useState<AccountType>("school");
  const [organization, setOrganization] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [locations, setLocations] = useState("");
  const [addStarterList, setAddStarterList] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (!isSupabaseConfigured()) {
      setSubmitted(true);
      setSubmitting(false);
      toast({
        title: "Account staged",
        description: "Configure Supabase env keys to send verification emails.",
        variant: "copper",
      });
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: organization.trim(),
            account_type: accountType,
            phone: phone.trim(),
            locations: locations
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean),
            add_starter_list: addStarterList,
          },
        },
      });

      if (error) {
        // Show user-friendly message instead of raw Supabase error details
        const errorMessage =
          error.message.includes("Email not confirmed")
            ? "Please check your email and confirm your address"
            : error.message.includes("Too many requests")
              ? "Too many attempts. Please try again later"
              : "Registration failed. Please try again.";

        toast({
          title: "Registration failed",
          description: errorMessage,
          variant: "error",
        });
        setSubmitting(false);
        return;
      }

      toast({
        title: "Verification email sent",
        description: `Check ${email.trim()} to activate your Deskmate ledger.`,
        variant: "copper",
      });
      setSubmitted(true);
    } catch (err) {
      // Show user-friendly message instead of raw error details
      const errorMessage = err instanceof Error ? "Registration failed. Please try again." : "Unable to register right now.";

      toast({
        title: "Registration error",
        description: errorMessage,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-12">
      {/* Left Brand Story Panel — Deep Ink */}
      <aside className="flex flex-col justify-between bg-deep-ink px-8 py-10 text-ivory lg:col-span-5 lg:px-12 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="focus-visible:outline-none">
            <DeskmateLogo variant="light" animated size="md" />
          </Link>
          <span className="rounded-full border border-light-copper/40 bg-copper/10 px-3 py-1 text-[11px] font-semibold tracking-[0.04em] text-light-copper">
            Free Account
          </span>
        </div>

        <motion.div
          className="my-12 space-y-6 lg:my-0"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION.duration.editorial, ease: MOTION.ease.paper }}
        >
          <h1 className="font-serif text-[38px] font-semibold leading-[1.08] tracking-[-0.02em] text-ivory sm:text-[48px]">
            Set up your{" "}
            <span className="italic font-normal text-light-copper">supply</span>
            <br />
            ledger in two minutes.
          </h1>

          <p className="max-w-sm text-sm leading-relaxed text-ivory/70">
            Tell us whether you manage supplies for a school, an office, or
            yourself. We will pre-populate your locations and a starter
            inventory list.
          </p>

          <div className="space-y-4 border-t border-white/10 pt-6">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-copper text-[11px] font-bold text-white">
                1
              </span>
              <div>
                <p className="text-xs font-semibold text-ivory">
                  Account &amp; organization
                </p>
                <p className="mt-0.5 text-xs text-ivory/60">
                  Choose school, office, or individual and verify email
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-light-copper/50 bg-copper/20 text-[11px] font-bold text-light-copper">
                2
              </span>
              <div>
                <p className="text-xs font-semibold text-ivory">
                  Locations &amp; starter items
                </p>
                <p className="mt-0.5 text-xs text-ivory/60">
                  Add classrooms or departments and begin tracking
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/12 bg-white/[0.04] p-4 text-xs leading-relaxed text-ivory/70">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-light-copper" />
              <p>
                Row-level privacy: only your organization sees your inventory.
                Deskmate admin can view stock health only to assist with
                restocks—you can turn sharing off anytime.
              </p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-ivory/50">
          <span>{BRAND.legalName} · Lagos</span>
          <span className="tabular-nums">WhatsApp {BRAND.whatsappDisplay}</span>
        </div>
      </aside>

      {/* Right Registration Form — Ivory */}
      <main className="paper-surface flex flex-col items-center justify-center px-6 py-10 lg:col-span-7 lg:px-14">
        <motion.div
          className="w-full max-w-[490px]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: MOTION.duration.editorial,
            delay: 0.08,
            ease: MOTION.ease.paper,
          }}
        >
          <div className="space-y-1">
            <h2 className="font-serif text-[32px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
              Create your customer account
            </h2>
            <p className="text-sm text-on-surface-variant">
              Unlock inventory tracking, low-stock alerts, and one-tap WhatsApp
              reordering.
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-[0_12px_36px_-20px_rgba(23,21,59,0.16)] sm:p-7">
            {submitted ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-container text-success">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="font-serif text-3xl font-semibold text-ink">
                  Check your email
                </h3>
                <p className="mx-auto max-w-sm text-sm text-on-surface-variant">
                  Your <span className="font-semibold text-ink">{accountType}</span>{" "}
                  account details for{" "}
                  <span className="font-semibold text-ink">
                    {organization || email}
                  </span>{" "}
                  are staged. Live Supabase Auth email verification wires in
                  Step 5.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    href="/login"
                    className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink"
                  >
                    Go to sign in
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex h-10 items-center justify-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low"
                  >
                    Return home
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex h-10 items-center justify-center rounded-[10px] bg-copper/10 text-copper/60 px-4 text-xs font-medium hover:text-copper transition-colors"
                  >
                    Register another account
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Account type */}
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Account type
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2.5">
                    {ACCOUNT_TYPES.map((type) => {
                      const Icon = type.icon;
                      const active = accountType === type.key;
                      return (
                        <button
                          key={type.key}
                          type="button"
                          onClick={() => setAccountType(type.key)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-1.5 rounded-[10px] border py-3 text-xs font-semibold transition-all cursor-pointer",
                            active
                              ? "border-ink bg-ivory text-ink ring-1 ring-ink"
                              : "border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4",
                              active ? "text-copper" : "text-slate"
                            )}
                          />
                          {type.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-org"
                      className="block text-xs font-semibold text-graphite"
                    >
                      {accountType === "individual"
                        ? "Full name"
                        : "Organization or name"}
                    </label>
                    <input
                      id="reg-org"
                      type="text"
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder={
                        accountType === "school"
                          ? "e.g. Corona Schools, Victoria Island"
                          : accountType === "office"
                          ? "e.g. Paystack Operations"
                          : "e.g. Tunde Adebayo"
                      }
                      className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-sm text-graphite outline-none focus:border-ink focus:ring-2 focus:ring-copper/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-phone"
                      className="block text-xs font-semibold text-graphite"
                    >
                      WhatsApp / Phone
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 803 000 0000"
                      className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-sm text-graphite outline-none focus:border-ink focus:ring-2 focus:ring-copper/20"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold text-graphite"
                    >
                      Email address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="bursar@coronaschools.org"
                      className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-sm text-graphite outline-none focus:border-ink focus:ring-2 focus:ring-copper/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold text-graphite"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-3 pr-9 text-sm text-graphite outline-none focus:border-ink focus:ring-2 focus:ring-copper/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate hover:text-ink cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-locations"
                    className="block text-xs font-semibold text-graphite"
                  >
                    Locations or departments
                  </label>
                  <input
                    id="reg-locations"
                    type="text"
                    value={locations}
                    onChange={(e) => setLocations(e.target.value)}
                    placeholder="Primary 3, Admin Office, Science Lab"
                    className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest px-3 text-sm text-graphite outline-none focus:border-ink focus:ring-2 focus:ring-copper/20"
                  />
                  <p className="mt-1 text-[11px] text-slate">
                    Separate multiple classrooms or offices with commas.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-outline-variant/80 bg-surface-low/65 p-3.5 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addStarterList}
                    onChange={(e) => setAddStarterList(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-outline-variant accent-ink"
                  />
                  <div>
                    <p className="font-semibold text-ink">
                      Add suggested starter list
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate">
                      Pre-load A4 paper, whiteboard markers, exercise books, and
                      pens.
                    </p>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ink text-sm font-semibold text-white transition-colors hover:bg-deep-ink disabled:opacity-70 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? "Creating account..."
                      : "Create account & verify email"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="pt-1 text-center text-xs text-slate">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-ink hover:text-copper"
                  >
                    Sign in
                  </Link>
                </p>
              </form>
            )}
          </div>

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
