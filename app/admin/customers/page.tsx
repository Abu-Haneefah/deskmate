"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  GraduationCap,
  MessageCircle,
  Plus,
  Search,
  Tag,
  User,
  Users,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/format";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

type CustomerType = string;
type FilterType = string;

interface CustomerRow {
  id: string;
  name: string;
  type: CustomerType;
  phone: string | null;
  email: string | null;
  area: string | null;
  orders: number;
  totalSpend: number;
  lowItems: number;
  sharing: boolean;
}

const DEFAULT_TYPE_META: Record<
  string,
  {
    label: string;
    plural: string;
    badgeVariant: "ink" | "copper" | "neutral";
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  school: {
    label: "School",
    plural: "Schools",
    badgeVariant: "ink",
    Icon: GraduationCap,
  },
  office: {
    label: "Business",
    plural: "Businesses",
    badgeVariant: "copper",
    Icon: Building2,
  },
  individual: {
    label: "Individual",
    plural: "Individuals",
    badgeVariant: "neutral",
    Icon: User,
  },
};

function getTypeMeta(type: string) {
  const key = type.trim().toLowerCase();
  if (DEFAULT_TYPE_META[key]) return DEFAULT_TYPE_META[key];
  const label = type
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Other";
  return {
    label,
    plural: label.endsWith("s") ? label : `${label}s`,
    badgeVariant: "copper" as const,
    Icon: Tag,
  };
}

export default function AdminCustomersPage() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [query, setQuery] = useState("");

  // Add customer modal state
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<string>("school");
  const [customType, setCustomType] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newArea, setNewArea] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const [orgsRes, salesRes, alertsRes] = await Promise.all([
        supabase
          .from("organizations")
          .select("id, name, account_type, phone, email, delivery_area, allow_admin_health_view")
          .order("created_at", { ascending: false }),
        supabase
          .from("sales")
          .select("organization_id, total_amount, status"),
        supabase
          .from("alerts")
          .select("organization_id, status")
          .eq("scope", "customer")
          .eq("status", "open"),
      ]);

      if (orgsRes.error) {
        toast({
          title: "Could not load customers",
          description: orgsRes.error.message,
          variant: "error",
        });
        setCustomers([]);
        return;
      }

      const orderStats = new Map<string, { orders: number; spend: number }>();
      for (const sale of salesRes.data ?? []) {
        if (!sale.organization_id || sale.status === "void") continue;
        const curr = orderStats.get(sale.organization_id) ?? { orders: 0, spend: 0 };
        curr.orders += 1;
        curr.spend += Number(sale.total_amount) || 0;
        orderStats.set(sale.organization_id, curr);
      }

      const lowCounts = new Map<string, number>();
      for (const alert of alertsRes.data ?? []) {
        if (!alert.organization_id) continue;
        lowCounts.set(alert.organization_id, (lowCounts.get(alert.organization_id) ?? 0) + 1);
      }

      const mapped: CustomerRow[] = (orgsRes.data ?? []).map((org) => {
        const stats = orderStats.get(org.id) ?? { orders: 0, spend: 0 };
        return {
          id: org.id,
          name: org.name,
          type: (org.account_type as CustomerType) ?? "individual",
          phone: org.phone ?? null,
          email: org.email ?? null,
          area: org.delivery_area ?? null,
          orders: stats.orders,
          totalSpend: stats.spend,
          lowItems: lowCounts.get(org.id) ?? 0,
          sharing: Boolean(org.allow_admin_health_view),
        };
      });

      setCustomers(mapped);
    } catch (err) {
      toast({
        title: "Could not load customers",
        description: err instanceof Error ? err.message : "Unexpected error loading customers.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCustomers();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadCustomers]);

  const customTypes = useMemo(() => {
    const builtIn = new Set(["school", "office", "individual"]);
    const found = new Set<string>();
    for (const c of customers) {
      const normalized = c.type.trim().toLowerCase();
      if (normalized && !builtIn.has(normalized)) found.add(normalized);
    }
    return Array.from(found).sort();
  }, [customers]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      all: customers.length,
      school: 0,
      office: 0,
      individual: 0,
    };
    for (const c of customers) {
      const key = c.type.trim().toLowerCase();
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const normalized = c.type.trim().toLowerCase();
      if (filter !== "all" && normalized !== filter) return false;
      if (!q) return true;
      return `${c.name} ${c.email ?? ""} ${c.phone ?? ""} ${c.area ?? ""} ${getTypeMeta(c.type).label}`
        .toLowerCase()
        .includes(q);
    });
  }, [customers, filter, query]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const resolvedType =
      newType === "__custom__" ? customType.trim().toLowerCase() : newType;

    if (!resolvedType) {
      toast({
        title: "Enter a custom type",
        description: "Please type a customer type such as NGO, Hotel, or Church.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("organizations").insert({
        name: newName.trim(),
        account_type: resolvedType,
        phone: newPhone.trim() || null,
        email: newEmail.trim() || null,
        delivery_area: newArea.trim() || null,
      });

      if (error) {
        toast({
          title: "Could not add customer",
          description: error.message,
          variant: "error",
        });
        return;
      }

      toast({
        title: "Customer added",
        description: `${newName.trim()} saved under ${getTypeMeta(resolvedType).plural}.`,
        variant: "copper",
      });

      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewArea("");
      setNewType("school");
      setCustomType("");
      setShowAdd(false);
      await loadCustomers();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Customers &amp;{" "}
            <span className="italic font-normal text-copper">accounts</span>
          </>
        }
        description="View schools, businesses, and individuals in one place — track spend, spot low stock, and follow up on WhatsApp."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
          >
            <Plus className="h-4 w-4 text-light-copper" />
            Add customer
          </button>
        }
      />

      {/* Segment KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { key: "all" as const, label: "All customers", count: counts.all, Icon: Users },
          { key: "school" as const, label: "Schools", count: counts.school, Icon: GraduationCap },
          { key: "office" as const, label: "Businesses", count: counts.office, Icon: Building2 },
          { key: "individual" as const, label: "Individuals", count: counts.individual, Icon: User },
        ].map(({ key, label, count, Icon }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "flex items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer",
                active
                  ? "border-ink bg-deep-ink text-ivory shadow-[0_12px_28px_-18px_rgba(23,21,59,0.5)]"
                  : "border-outline-variant bg-surface-lowest text-ink hover:border-copper/45"
              )}
            >
              <div>
                <p
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-[0.06em]",
                    active ? "text-ivory/65" : "text-slate"
                  )}
                >
                  {label}
                </p>
                <p className="mt-1.5 font-serif text-3xl font-semibold leading-none tabular-nums">
                  {count}
                </p>
              </div>
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  active ? "bg-white/10 text-light-copper" : "bg-surface-low text-copper"
                )}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all", label: `All (${counts.all ?? 0})` },
            { key: "school", label: `Schools (${counts.school ?? 0})` },
            { key: "office", label: `Businesses (${counts.office ?? 0})` },
            { key: "individual", label: `Individuals (${counts.individual ?? 0})` },
            ...customTypes.map((ct) => ({
              key: ct,
              label: `${getTypeMeta(ct).plural} (${counts[ct] ?? 0})`,
            })),
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                filter === tab.key
                  ? "bg-ink text-white"
                  : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email, area…"
            className="h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-9 pr-3 text-xs text-graphite outline-none focus:border-ink"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2.5 rounded-2xl border border-outline-variant bg-surface-lowest p-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-12 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No customers found"
          description={
            customers.length === 0
              ? "Add your first school, business, or individual customer to start tracking orders and follow-ups."
              : "No accounts match the selected segment or search filter."
          }
          action={
            <button
              type="button"
              onClick={() => {
                if (customers.length === 0) {
                  setShowAdd(true);
                } else {
                  setFilter("all");
                  setQuery("");
                }
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              {customers.length === 0 ? "Add customer" : "Show all customers"}
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  <th className="px-5 py-3">Customer / Organization</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Total spend</th>
                  <th className="px-4 py-3 text-center">Low items</th>
                  <th className="px-5 py-3 text-right">Follow up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {filtered.map((cust) => {
                  const meta = getTypeMeta(cust.type);
                  return (
                    <tr key={cust.id} className="hover:bg-surface-low/40 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-ink">{cust.name}</p>
                        {cust.area && (
                          <p className="mt-0.5 text-[11px] text-slate">{cust.area}</p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-4 text-[11px] text-graphite">
                        <p>{cust.phone || "—"}</p>
                        {cust.email && (
                          <p className="mt-0.5 text-slate">{cust.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-graphite tabular-nums">
                        {cust.orders}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-ink tabular-nums">
                        {formatNaira(cust.totalSpend)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Badge
                          variant={
                            !cust.sharing
                              ? "neutral"
                              : cust.lowItems > 0
                                ? "copper"
                                : "success"
                          }
                        >
                          {cust.sharing
                            ? cust.lowItems > 0
                              ? `${cust.lowItems} low`
                              : "Healthy"
                            : "Private"}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <a
                          href={buildWhatsAppMessageUrl(
                            `Hello ${cust.name}, checking in from Deskmate regarding your upcoming stationery restock.`,
                            cust.phone ?? undefined
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-ink hover:bg-sand"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-copper" />
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdd(false)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleCreateCustomer}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Add <span className="italic font-normal text-copper">customer</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Customer / Organization name
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Corona Schools, Victoria Island"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Customer type
                  </label>
                  <Select
                    value={newType}
                    onChange={setNewType}
                    className="mt-1"
                    options={[
                      { value: "school", label: "School" },
                      { value: "office", label: "Business / Office" },
                      { value: "individual", label: "Individual" },
                      { value: "__custom__", label: "Custom type…" },
                    ]}
                  />
                  {newType === "__custom__" && (
                    <input
                      required
                      type="text"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="e.g. Church, Hotel, Hospital, NGO"
                      className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  )}
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      WhatsApp / Phone
                    </label>
                    <input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="2348030001122"
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-graphite">
                      Delivery area
                    </label>
                    <input
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value)}
                      placeholder="e.g. Lekki Phase 1"
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="admin@school.edu.ng"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving…" : "Save customer"}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
