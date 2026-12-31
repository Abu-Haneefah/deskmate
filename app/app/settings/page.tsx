"use client";

import { useState } from "react";
import { Plus, Save, X } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { useCustomerPortal } from "@/features/customer/CustomerPortalProvider";

export default function CustomerSettingsPage() {
  const { toast } = useToast();
  const { profile, locations, updateProfile, addLocation, removeLocation } = useCustomerPortal();

  const [fullName, setFullName] = useState(profile.fullName);
  const [organizationName, setOrganizationName] = useState(profile.organizationName);
  const [accountType, setAccountType] = useState(profile.accountType);
  const [phone, setPhone] = useState(profile.phone);
  const [deliveryArea, setDeliveryArea] = useState(profile.deliveryArea);
  const [dailyDigest, setDailyDigest] = useState(profile.dailyDigestEnabled);
  const [allowHealth, setAllowHealth] = useState(profile.allowAdminHealthView);
  const [newLoc, setNewLoc] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: fullName.trim() || profile.fullName,
      organizationName: organizationName.trim() || profile.organizationName,
      accountType,
      phone: phone.trim(),
      deliveryArea: deliveryArea.trim(),
      dailyDigestEnabled: dailyDigest,
      allowAdminHealthView: allowHealth,
    });
    toast({
      title: "Workspace settings saved",
      description: `${organizationName.trim() || profile.organizationName} updated.`,
      variant: "copper",
    });
  };

  const handleAddLocation = () => {
    if (!newLoc.trim()) return;
    addLocation(newLoc);
    toast({
      title: "Location added",
      description: `${newLoc.trim()} is now available for filtering and usage logs.`,
      variant: "info",
    });
    setNewLoc("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Workspace{" "}
            <span className="italic font-normal text-copper">settings</span>
          </>
        }
        description="Manage your school, business, or individual profile, storage locations, and alert preferences."
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 xl:col-span-7"
        >
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Account profile
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-graphite">
                Your name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">
                Account type
              </label>
              <Select
                value={accountType}
                onChange={setAccountType}
                className="mt-1"
                options={[
                  { value: "school", label: "School" },
                  { value: "office", label: "Business / Office" },
                  { value: "individual", label: "Individual" },
                ]}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-graphite">
                Organization / workspace name
              </label>
              <input
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">
                WhatsApp / Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-graphite">
                Delivery area
              </label>
              <input
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-outline-variant/60 pt-4 text-xs">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-semibold text-ink">Daily email digest</p>
                <p className="text-slate">Receive a summary when supplies drop below reorder level</p>
              </div>
              <input
                type="checkbox"
                checked={dailyDigest}
                onChange={(e) => setDailyDigest(e.target.checked)}
                className="h-4 w-4 accent-ink cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-semibold text-ink">Allow Deskmate health view</p>
                <p className="text-slate">Let your Deskmate rep see low-stock counts to suggest timely restocks</p>
              </div>
              <input
                type="checkbox"
                checked={allowHealth}
                onChange={(e) => setAllowHealth(e.target.checked)}
                className="h-4 w-4 accent-ink cursor-pointer"
              />
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
          >
            <Save className="h-3.5 w-3.5 text-light-copper" />
            Save settings
          </button>
        </form>

        <div className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 xl:col-span-5">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Locations &amp; departments
            </h2>
            <p className="text-xs text-slate">
              Organize supplies by classroom, office wing, or store room
            </p>
          </div>

          <div className="flex gap-2">
            <input
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              placeholder="e.g. Science Lab"
              className="h-10 flex-1 rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
            />
            <button
              type="button"
              onClick={handleAddLocation}
              className="inline-flex h-10 items-center gap-1 rounded-[10px] bg-ink px-3.5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-light-copper" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {locations.map((loc) => (
              <span
                key={loc}
                className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3 py-1 text-xs font-medium text-ink"
              >
                {loc}
                <button
                  type="button"
                  onClick={() => removeLocation(loc)}
                  aria-label={`Remove ${loc}`}
                  className="rounded-full p-0.5 text-slate hover:bg-sand hover:text-error cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
