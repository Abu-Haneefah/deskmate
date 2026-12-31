"use client";

import { useState } from "react";
import { MapPin, Menu, MessageCircle, Plus, Search, X } from "lucide-react";
import { CustomerSidebar } from "./CustomerSidebar";
import { CustomerAuthGuard } from "./CustomerAuthGuard";
import {
  CustomerPortalProvider,
  suggestedReorderQty,
  useCustomerPortal,
} from "@/features/customer/CustomerPortalProvider";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

function CustomerShellInner({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addingLocation, setAddingLocation] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");
  const {
    profile,
    locations,
    addLocation,
    lowItems,
    items,
    searchQuery,
    setSearchQuery,
    selectedLocation,
    setSelectedLocation,
  } = useCustomerPortal();

  const handleCreateLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newLocationName.trim();
    if (!cleaned) return;
    addLocation(cleaned);
    setSelectedLocation(cleaned);
    setNewLocationName("");
    setAddingLocation(false);
    toast({
      title: "Location created",
      description: `${cleaned} is now active in your location filter.`,
      variant: "copper",
    });
  };

  const itemsForWhatsapp = lowItems.length > 0 ? lowItems : items.slice(0, 3);
  const reorderUrl = buildWhatsAppOrderUrl({
    organization: profile.organizationName,
    items: itemsForWhatsapp.map((i) => ({
      name: i.name,
      packSize: i.unit,
      quantity: suggestedReorderQty(i),
      unitPrice: i.lastCost,
    })),
  });

  return (
    <div className="flex min-h-screen bg-ivory text-graphite">
      <CustomerSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-outline-variant/80 bg-ivory/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest text-ink lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative hidden w-full max-w-md sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search supplies, locations, or receipts..."
                className="h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-9 pr-3 text-xs text-graphite outline-none focus:border-ink"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-1.5 sm:flex">
              {addingLocation ? (
                <form
                  onSubmit={handleCreateLocation}
                  className="flex items-center gap-1.5"
                >
                  <input
                    autoFocus
                    value={newLocationName}
                    onChange={(e) => setNewLocationName(e.target.value)}
                    placeholder="New location name…"
                    className="h-9 w-40 rounded-[10px] border border-copper bg-surface-lowest px-2.5 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center rounded-[10px] bg-ink px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingLocation(false)}
                    aria-label="Cancel"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest text-slate hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <>
                  <div className="w-[155px]">
                    <Select
                      value={selectedLocation}
                      onChange={setSelectedLocation}
                      ariaLabel="Filter by location"
                      options={[
                        { value: "all", label: "All locations" },
                        ...locations.map((loc) => ({ value: loc, label: loc })),
                      ]}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingLocation(true)}
                    title="Create custom location"
                    aria-label="Create custom location"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-outline-variant bg-surface-lowest text-ink transition-colors hover:border-copper hover:text-copper cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            <a
              href={reorderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink"
            >
              <MessageCircle className="h-3.5 w-3.5 text-light-copper" />
              <span className="hidden sm:inline">Reorder on WhatsApp</span>
              <span className="sm:hidden">Reorder</span>
            </a>
          </div>
        </header>

        {/* Mobile location pill indicator */}
        {selectedLocation !== "all" && (
          <div className="flex items-center justify-between border-b border-outline-variant/60 bg-surface-low/60 px-4 py-1.5 text-[11px] sm:hidden">
            <span className="inline-flex items-center gap-1 text-slate">
              <MapPin className="h-3 w-3 text-copper" />
              {selectedLocation}
            </span>
            <button
              type="button"
              onClick={() => setSelectedLocation("all")}
              className="font-semibold text-ink cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function CustomerShell({ children }: { children: React.ReactNode }) {
  return (
    <CustomerAuthGuard>
      <CustomerPortalProvider>
        <CustomerShellInner>{children}</CustomerShellInner>
      </CustomerPortalProvider>
    </CustomerAuthGuard>
  );
}
