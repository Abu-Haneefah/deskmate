"use client";

import { useEffect, useState } from "react";
import { Camera, CheckCircle2, MessageCircle, Save } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { useMotionPreferences } from "@/components/motion/MotionPreferencesProvider";
import { useAdminProfile } from "@/features/admin/AdminProfileProvider";
import { uploadProductImageToCloudinary } from "@/lib/cloudinary";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BRAND } from "@/config/brand";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";

export default function AdminSettingsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { animationsEnabled, setAnimationsEnabled } = useMotionPreferences();
  const { profile, updateProfile } = useAdminProfile();

  // Admin Profile State
  const [fullName, setFullName] = useState(profile.fullName);
  const [roleTitle, setRoleTitle] = useState(profile.roleTitle);
  const [adminEmail, setAdminEmail] = useState(profile.email);
  const [adminPhone, setAdminPhone] = useState(profile.phone);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Sync when localStorage loads
  useEffect(() => {
    const id = window.setTimeout(() => {
      setFullName(profile.fullName);
      setRoleTitle(profile.roleTitle);
      setAdminEmail(profile.email);
      setAdminPhone(profile.phone);
      setAvatarUrl(profile.avatarUrl);
    }, 0);
    return () => window.clearTimeout(id);
  }, [profile]);

  // Store Settings State
  const [businessName, setBusinessName] = useState<string>(BRAND.legalName);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(BRAND.whatsappNumber);
  const [supportEmail, setSupportEmail] = useState<string>(BRAND.email);
  const [lowStockLevel, setLowStockLevel] = useState<number>(
    BRAND.defaultLowStockLevel
  );
  const [receiptFooter, setReceiptFooter] = useState(
    "Thank you for choosing Deskmate. Goods received in good condition."
  );
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadProductImageToCloudinary(
        file,
        "deskmate/avatars"
      );
      setAvatarUrl(uploaded.secure_url);
    } catch {
      // Fallback preview if Cloudinary preset isn't configured yet
      setAvatarUrl(URL.createObjectURL(file));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirm({
      title: "Save profile & store settings?",
      description:
        "Your updated admin profile (name, avatar, contact) and store operational defaults will apply immediately.",
      summary: [
        { label: "Admin name", value: fullName },
        { label: "WhatsApp number", value: whatsappNumber },
        { label: "Default low-stock level", value: `${lowStockLevel} units` },
        { label: "Anonymous tracking", value: trackingEnabled ? "Enabled" : "Off" },
      ],
      confirmLabel: "Save changes",
    });

    if (ok) {
      const result = await updateProfile({
        fullName: fullName.trim() || profile.fullName,
        roleTitle: roleTitle.trim() || profile.roleTitle,
        email: adminEmail.trim() || profile.email,
        phone: adminPhone.trim() || profile.phone,
        avatarUrl,
      });

      if (result.error) {
        toast({
          title: "Could not save profile",
          description: result.error,
          variant: "error",
        });
        return;
      }

      if (isSupabaseConfigured()) {
        try {
          const supabase = createSupabaseBrowserClient();
          await supabase
            .from("store_settings")
            .update({
              business_name: businessName,
              whatsapp_number: whatsappNumber,
              support_email: supportEmail,
              default_low_stock_level: lowStockLevel,
              receipt_footer_note: receiptFooter,
              tracking_enabled: trackingEnabled,
            })
            .eq("id", 1);
        } catch {
          // Non-fatal if store_settings row not seeded yet
        }
      }

      toast({
        title: "Profile & settings saved",
        description: `Updated as ${fullName.trim() || profile.fullName}.`,
        variant: "copper",
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        title={
          <>
            Profile &amp;{" "}
            <span className="italic font-normal text-copper">settings</span>
          </>
        }
        description="Edit your Super Admin profile photo and details, WhatsApp number, low-stock threshold, and receipt copy."
        actions={
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
          >
            <Save className="h-3.5 w-3.5 text-light-copper" />
            Save changes
          </button>
        }
      />

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success-container px-4 py-3 text-xs font-semibold text-on-success-container">
          <CheckCircle2 className="h-4 w-4" />
          Profile and store settings saved.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Admin Profile Editing Card */}
          <section className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Super Admin profile
            </h2>

            <div className="flex flex-wrap items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-copper/40 bg-deep-ink flex items-center justify-center">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-serif text-2xl font-semibold text-light-copper">
                    {fullName.trim().charAt(0).toUpperCase() || "D"}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-low px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-sand">
                  <Camera className="h-3.5 w-3.5 text-copper" />
                  <span>
                    {uploadingAvatar ? "Uploading..." : "Upload profile photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(null)}
                    className="ml-3 text-xs font-medium text-slate hover:text-error cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                <p className="text-[11px] text-slate">
                  Uploads via Cloudinary and updates the sidebar immediately.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Full name
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Role title
                </label>
                <input
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Admin email
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Phone / WhatsApp
                </label>
                <input
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Business &amp; WhatsApp
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Business name
                </label>
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Support email
                </label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite">
                WhatsApp order number (digits only)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="h-10 flex-1 rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                />
                <a
                  href={buildWhatsAppMessageUrl(
                    "Test message from Deskmate Admin Settings",
                    whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-ink hover:bg-sand"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-copper" />
                  Test link
                </a>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Inventory &amp; receipts
            </h2>

            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-graphite">
                Default low-stock level
              </label>
              <input
                type="number"
                min={0}
                value={lowStockLevel}
                onChange={(e) => setLowStockLevel(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite">
                Receipt footer note
              </label>
              <textarea
                rows={3}
                value={receiptFooter}
                onChange={(e) => setReceiptFooter(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-outline-variant p-3 text-sm outline-none focus:border-ink"
              />
            </div>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Privacy &amp; motion
            </h2>

            <label className="flex items-start justify-between gap-4 rounded-xl border border-outline-variant/80 bg-surface-low/60 p-4 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Anonymous storefront tracking
                </p>
                <p className="mt-0.5 text-[11px] text-slate">
                  Logs page views and WhatsApp clicks without IP addresses or
                  personal details.
                </p>
              </div>
              <input
                type="checkbox"
                checked={trackingEnabled}
                onChange={(e) => setTrackingEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-ink"
              />
            </label>

            <label className="flex items-start justify-between gap-4 rounded-xl border border-outline-variant/80 bg-surface-low/60 p-4 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Animations enabled
                </p>
                <p className="mt-0.5 text-[11px] text-slate">
                  Toggle ink-and-paper transitions globally for this browser.
                </p>
              </div>
              <input
                type="checkbox"
                checked={animationsEnabled}
                onChange={(e) => setAnimationsEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-ink"
              />
            </label>
          </section>

          <section className="rounded-2xl border border-outline-variant bg-deep-ink p-6 text-ivory space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-light-copper">
              Receipt Preview
            </p>
            <p className="font-serif text-2xl font-medium">{businessName}</p>
            <p className="text-xs text-ivory/60 tabular-nums">
              DM-2026-0148 · WhatsApp +{whatsappNumber}
            </p>
            <div className="border-t border-white/10 pt-3 text-xs leading-relaxed text-ivory/75">
              {receiptFooter}
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
