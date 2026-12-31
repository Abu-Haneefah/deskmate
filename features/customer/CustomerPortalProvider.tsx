"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface CustomerInventoryItem {
  id: string;
  name: string;
  category: string;
  location: string;
  unit: string;
  quantity: number;
  piecesPerPack?: number; // e.g. 24, 50, 90 pieces inside one pack (defaults to 1)
  loosePieces?: number; // opened-pack remainder pieces
  reorderLevel: number;
  dailyUsageRate: number; // average units/day for runway estimate
  lastCost: number;
}

export function parsePiecesPerPack(label?: string): number {
  if (!label) return 1;
  const match = label.match(/(?:pack\s+of|box\s+of|set\s+of|\()\s*(\d+)/i);
  if (match) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n > 1) return Math.floor(n);
  }
  const pcsMatch = label.match(/(\d+)\s*(?:pcs|pieces|sheets|units|pens|books|markers)/i);
  if (pcsMatch) {
    const n = Number(pcsMatch[1]);
    if (Number.isFinite(n) && n > 1) return Math.floor(n);
  }
  return 1;
}

function getAdminPiecesPerPack(itemName: string, unit?: string): number {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("deskmate-inventory-v1");
      if (raw) {
        const rows = JSON.parse(raw) as Array<{
          name?: string;
          packSize?: string;
          piecesPerPack?: number;
        }>;
        if (Array.isArray(rows)) {
          const target = itemName.trim().toLowerCase();
          const targetBase = target.split(" (")[0].trim();
          const matched = rows.find((r) => {
            const rName = (r.name ?? "").trim().toLowerCase();
            if (!rName) return false;
            return (
              rName === target ||
              rName === targetBase ||
              target.startsWith(rName)
            );
          });
          if (matched && typeof matched.piecesPerPack === "number" && matched.piecesPerPack >= 1) {
            return Math.floor(matched.piecesPerPack);
          }
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }
  return parsePiecesPerPack(`${itemName} ${unit ?? ""}`);
}

export function getTotalPieces(item: CustomerInventoryItem): number {
  const ppp = Math.max(1, Math.floor(item.piecesPerPack ?? 1));
  const loose = Math.max(0, Math.floor(item.loosePieces ?? 0));
  return Math.max(0, Math.floor(item.quantity)) * ppp + loose;
}

export function formatStockBalance(item: CustomerInventoryItem): string {
  const ppp = Math.max(1, Math.floor(item.piecesPerPack ?? 1));
  const loose = Math.max(0, Math.floor(item.loosePieces ?? 0));
  if (ppp > 1 && loose > 0) {
    return `${item.quantity} ${item.unit} + ${loose} pcs`;
  }
  return `${item.quantity} ${item.unit}`;
}

export interface CustomerActivity {
  id: string;
  kind: "usage" | "stock_in" | "receipt_sync" | "adjustment";
  title: string;
  subtitle: string;
  itemId?: string;
  quantityDelta: number;
  unitCost?: number;
  dateIso: string;
}

export interface CustomerOrderReceipt {
  id: string;
  receiptNumber: string;
  receiptToken?: string | null;
  dateIso: string;
  itemsCount: number;
  totalAmount: number;
  status: "Paid" | "Partial" | "Unpaid";
  synced: boolean;
}

export interface CustomerProfile {
  fullName: string;
  email: string;
  organizationName: string;
  accountType: string; // school | office | individual | custom
  phone: string;
  deliveryArea: string;
  dailyDigestEnabled: boolean;
  allowAdminHealthView: boolean;
  avatarUrl: string | null;
}

interface StoredPortalState {
  profile: CustomerProfile;
  locations: string[];
  items: CustomerInventoryItem[];
  activity: CustomerActivity[];
  orders: CustomerOrderReceipt[];
  syncedOrderIds?: string[];
}

const STORAGE_KEY = "deskmate-customer-portal-v3";

const DEFAULT_PROFILE: CustomerProfile = {
  fullName: "Account Owner",
  email: "",
  organizationName: "My Workspace",
  accountType: "school",
  phone: "",
  deliveryArea: "",
  dailyDigestEnabled: true,
  allowAdminHealthView: true,
  avatarUrl: null,
};

const DEFAULT_LOCATIONS: string[] = [];

const DEFAULT_ITEMS: CustomerInventoryItem[] = [];

const DEFAULT_ACTIVITY: CustomerActivity[] = [];

const DEFAULT_ORDERS: CustomerOrderReceipt[] = [];

export function estimateDaysLeft(item: CustomerInventoryItem): number {
  if (item.quantity <= 0) return 0;
  const rate = Math.max(0.05, item.dailyUsageRate || 0.25);
  return Math.max(1, Math.round(item.quantity / rate));
}

export function suggestedReorderQty(item: CustomerInventoryItem): number {
  return Math.max(2, Math.ceil(item.reorderLevel * 2.5));
}

interface CustomerPortalContextValue {
  profile: CustomerProfile;
  locations: string[];
  items: CustomerInventoryItem[];
  activity: CustomerActivity[];
  orders: CustomerOrderReceipt[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;
  lowItems: CustomerInventoryItem[];
  stockHealthPct: number;
  shortestRunwayItem: { item: CustomerInventoryItem; days: number } | null;
  monthlySpend: number;
  currentMonthLabel: string;
  updateProfile: (patch: Partial<CustomerProfile>) => void;
  addLocation: (name: string) => void;
  removeLocation: (name: string) => void;
  logUsage: (params: {
    itemId: string;
    quantity: number;
    location: string;
    mode?: "packs" | "pieces";
    usedBy?: string;
    note?: string;
  }) => void;
  stockIn: (params: {
    itemId: string;
    quantity: number;
    unitCost?: number;
    location?: string;
    note?: string;
  }) => void;
  addItem: (item: Omit<CustomerInventoryItem, "id">) => void;
  updateItem: (id: string, patch: Partial<CustomerInventoryItem>) => void;
  deleteItem: (id: string) => void;
  recordPlacedOrder: (params: {
    orderRef: string;
    itemsCount: number;
    totalAmount: number;
    note?: string;
  }) => void;
}

const CustomerPortalContext = createContext<CustomerPortalContextValue | null>(
  null
);

export function CustomerPortalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [locations, setLocations] = useState<string[]>(DEFAULT_LOCATIONS);
  const [items, setItems] = useState<CustomerInventoryItem[]>(DEFAULT_ITEMS);
  const [activity, setActivity] = useState<CustomerActivity[]>(DEFAULT_ACTIVITY);
  const [orders, setOrders] = useState<CustomerOrderReceipt[]>(DEFAULT_ORDERS);
  const [syncedOrderIds, setSyncedOrderIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [currentPeriod, setCurrentPeriod] = useState<{
    month: number;
    year: number;
    label: string;
  } | null>(null);
  const hydratedRef = useRef(false);
  const idCounterRef = useRef(100);

  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}-${Math.random().toString(36).slice(2, 6)}`;
  };

  // Persist snapshot helper
  const saveState = useCallback((next: StoredPortalState) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Hydrate from localStorage + live Supabase Auth profile
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = new Date();
      setCurrentPeriod({
        month: now.getMonth(),
        year: now.getFullYear(),
        label: now.toLocaleString("en-NG", {
          month: "short",
          year: "numeric",
        }),
      });
      try {
        // Purge old cached demo keys so previous starter items never persist
        window.localStorage.removeItem("deskmate-customer-portal-v1");
        window.localStorage.removeItem("deskmate-customer-portal-v2");

        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredPortalState>;
          if (parsed.profile) {
            setProfile((prev) => ({ ...prev, ...parsed.profile }));
          }
          if (Array.isArray(parsed.locations)) {
            setLocations(parsed.locations);
          }
          if (Array.isArray(parsed.items)) {
            setItems(
              parsed.items.map((item) => ({
                ...item,
                piecesPerPack: getAdminPiecesPerPack(item.name, item.unit),
              }))
            );
          }
          if (Array.isArray(parsed.activity)) {
            setActivity(parsed.activity);
          }
          if (Array.isArray(parsed.orders)) {
            setOrders(parsed.orders);
          }
          if (Array.isArray(parsed.syncedOrderIds)) {
            setSyncedOrderIds(parsed.syncedOrderIds);
          }
        }
      } catch {
        // Ignore parse errors
      }
      hydratedRef.current = true;

      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        void supabase.auth.getUser().then(async ({ data: { user } }) => {
          if (!user) return;
          const meta = user.user_metadata as
            | {
                full_name?: string;
                avatar_url?: string;
                organization_name?: string;
                account_type?: string;
                phone?: string;
              }
            | undefined;

          const { data: prof } = await supabase
            .from("profiles")
            .select("full_name, email, phone, organization_id")
            .eq("id", user.id)
            .maybeSingle();

          let orgName = meta?.organization_name;
          let orgType = meta?.account_type;
          let orgArea: string | undefined;

          if (prof?.organization_id) {
            const { data: org } = await supabase
              .from("organizations")
              .select("name, account_type, delivery_area, phone, allow_admin_health_view, alert_frequency")
              .eq("id", prof.organization_id)
              .maybeSingle();

            if (org) {
              orgName = org.name;
              orgType = org.account_type;
              orgArea = org.delivery_area ?? undefined;
            }
          }

          setProfile((prev) => ({
            ...prev,
            fullName: prof?.full_name || meta?.full_name || prev.fullName,
            email: prof?.email || user.email || prev.email,
            phone: prof?.phone || meta?.phone || prev.phone,
            organizationName:
              orgName ||
              (meta?.full_name ? `${meta.full_name}` : prev.organizationName),
            accountType: orgType || prev.accountType,
            deliveryArea: orgArea || prev.deliveryArea,
            avatarUrl: meta?.avatar_url || prev.avatarUrl,
          }));

          // Auto-sync delivered orders into customer inventory & dropdowns
          const { data: deliveredOrders } = await supabase
            .from("customer_orders")
            .select(
              "id, order_ref, delivery_location, items, total_amount, receipt_number, receipt_token, created_at, updated_at"
            )
            .eq("status", "delivered")
            .order("created_at", { ascending: true });

          if (deliveredOrders && deliveredOrders.length > 0) {
            const existingRaw = window.localStorage.getItem(STORAGE_KEY);
            let knownIds: string[] = [];
            if (existingRaw) {
              try {
                const p = JSON.parse(existingRaw) as Partial<StoredPortalState>;
                if (Array.isArray(p.syncedOrderIds)) {
                  knownIds = p.syncedOrderIds;
                }
              } catch {
                // ignore
              }
            }
            const knownSet = new Set(knownIds);
            const unsynced = deliveredOrders.filter((o) => !knownSet.has(o.id));

            if (unsynced.length > 0) {
              const addedIds = unsynced.map((o) => o.id);
              const newLocations: string[] = [];
              const newActivities: CustomerActivity[] = [];
              const newOrderRows: CustomerOrderReceipt[] = [];

              setItems((prevItems) => {
                const nextItems = [...prevItems];
                for (const ord of unsynced) {
                  const loc = ord.delivery_location?.trim() || "Main Store";
                  if (!newLocations.includes(loc)) newLocations.push(loc);

                  const rawItems = Array.isArray(ord.items)
                    ? (ord.items as Array<{
                        name?: string;
                        quantity?: number;
                        unit?: string;
                        unitPrice?: number;
                      }>)
                    : [];

                  let totalQty = 0;
                  for (const line of rawItems) {
                    const name = (line.name ?? "").trim();
                    if (!name) continue;
                    const qty = Math.max(1, Math.floor(Number(line.quantity) || 1));
                    const unit = (line.unit ?? "units").trim() || "units";
                    const cost = Math.max(0, Number(line.unitPrice) || 0);
                    totalQty += qty;

                    const matchIdx = nextItems.findIndex(
                      (i) =>
                        i.name.toLowerCase() === name.toLowerCase() &&
                        i.location.toLowerCase() === loc.toLowerCase()
                    );

                    if (matchIdx >= 0) {
                      const syncedPpp = getAdminPiecesPerPack(name, unit);
                      nextItems[matchIdx] = {
                        ...nextItems[matchIdx],
                        quantity: nextItems[matchIdx].quantity + qty,
                        piecesPerPack: syncedPpp,
                        lastCost: cost > 0 ? cost : nextItems[matchIdx].lastCost,
                      };
                    } else {
                      const detectedPpp = getAdminPiecesPerPack(name, unit);
                      nextItems.push({
                        id: nextId("del"),
                        name,
                        category: "Delivered supply",
                        location: loc,
                        unit,
                        quantity: qty,
                        piecesPerPack: detectedPpp,
                        loosePieces: 0,
                        reorderLevel: Math.max(1, Math.floor(qty * 0.25)),
                        dailyUsageRate: 0.25,
                        lastCost: cost,
                      });
                    }
                  }

                  const receiptRef = ord.receipt_number || ord.order_ref;
                  newActivities.push({
                    id: nextId("act"),
                    kind: "receipt_sync",
                    title: `Delivered order ${ord.order_ref} (${totalQty} items)`,
                    subtitle: `${loc} · Added automatically to My Inventory`,
                    quantityDelta: totalQty,
                    dateIso: ord.updated_at || ord.created_at,
                  });

                  newOrderRows.push({
                    id: ord.id,
                    receiptNumber: receiptRef,
                    receiptToken: ord.receipt_token ?? null,
                    dateIso: ord.created_at,
                    itemsCount: totalQty,
                    totalAmount: Number(ord.total_amount) || 0,
                    status: "Paid",
                    synced: true,
                  });
                }
                return nextItems;
              });

              if (newLocations.length > 0) {
                setLocations((prev) => {
                  const merged = [...prev];
                  for (const loc of newLocations) {
                    if (!merged.includes(loc)) merged.push(loc);
                  }
                  return merged;
                });
              }

              if (newActivities.length > 0) {
                setActivity((prev) => [...newActivities.reverse(), ...prev]);
              }

              if (newOrderRows.length > 0) {
                setOrders((prev) => {
                  const existingRefs = new Set(prev.map((o) => o.receiptNumber));
                  const fresh = newOrderRows.filter(
                    (o) => !existingRefs.has(o.receiptNumber)
                  );
                  return [...fresh, ...prev];
                });
              }

              setSyncedOrderIds((prev) =>
                Array.from(new Set([...prev, ...addedIds]))
              );
            }
          }
        });
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveState({ profile, locations, items, activity, orders, syncedOrderIds });
  }, [profile, locations, items, activity, orders, syncedOrderIds, saveState]);

  const updateProfile = useCallback((patch: Partial<CustomerProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const addLocation = useCallback((name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    setLocations((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
  }, []);

  const removeLocation = useCallback((name: string) => {
    setLocations((prev) => prev.filter((l) => l !== name));
  }, []);

  const logUsage = useCallback(
    ({
      itemId,
      quantity,
      location,
      mode = "packs",
      usedBy,
      note,
    }: {
      itemId: string;
      quantity: number;
      location: string;
      mode?: "packs" | "pieces";
      usedBy?: string;
      note?: string;
    }) => {
      const qty = Math.max(1, Math.floor(quantity));
      setItems((prev) => {
        const target = prev.find((i) => i.id === itemId);
        if (!target) return prev;

        const ppp = Math.max(1, Math.floor(target.piecesPerPack ?? 1));
        const usingPieces = mode === "pieces" && ppp > 1;
        const unitLabel = usingPieces ? "pcs" : target.unit;

        let nextQuantity = target.quantity;
        let nextLoose = Math.max(0, Math.floor(target.loosePieces ?? 0));
        let deducted = qty;

        if (usingPieces) {
          const total = getTotalPieces(target);
          deducted = Math.min(qty, total);
          const remaining = Math.max(0, total - deducted);
          nextQuantity = Math.floor(remaining / ppp);
          nextLoose = remaining % ppp;
        } else {
          deducted = Math.min(qty, target.quantity);
          nextQuantity = Math.max(0, target.quantity - deducted);
        }

        if (deducted > 0) {
          setActivity((act) => [
            {
              id: nextId("act"),
              kind: "usage",
              title: `Used ${deducted} ${unitLabel} ${target.name}`,
              subtitle: `${location} · ${note?.trim() || `Logged by ${usedBy || profile.fullName}`}`,
              itemId,
              quantityDelta: -deducted,
              dateIso: new Date().toISOString(),
            },
            ...act,
          ]);
        }

        return prev.map((i) =>
          i.id === itemId
            ? { ...i, quantity: nextQuantity, loosePieces: nextLoose }
            : i
        );
      });
    },
    [profile.fullName]
  );

  const stockIn = useCallback(
    ({
      itemId,
      quantity,
      unitCost,
      location,
      note,
    }: {
      itemId: string;
      quantity: number;
      unitCost?: number;
      location?: string;
      note?: string;
    }) => {
      const qty = Math.max(1, Math.floor(quantity));
      setItems((prev) => {
        const target = prev.find((i) => i.id === itemId);
        if (target) {
          setActivity((act) => [
            {
              id: nextId("act"),
              kind: "stock_in",
              title: `Stocked in ${qty} ${target.unit} ${target.name}`,
              subtitle: `${location || target.location} · ${note?.trim() || "Manual stock in"}`,
              itemId,
              quantityDelta: qty,
              unitCost: unitCost ?? target.lastCost,
              dateIso: new Date().toISOString(),
            },
            ...act,
          ]);
        }
        return prev.map((i) =>
          i.id === itemId
            ? {
                ...i,
                quantity: i.quantity + qty,
                lastCost:
                  typeof unitCost === "number" && unitCost >= 0
                    ? unitCost
                    : i.lastCost,
                location: location || i.location,
              }
            : i
        );
      });
    },
    []
  );

  const addItem = useCallback((item: Omit<CustomerInventoryItem, "id">) => {
    const newItem: CustomerInventoryItem = { ...item, id: nextId("item") };
    setItems((prev) => [newItem, ...prev]);
    setLocations((prev) =>
      prev.includes(item.location) ? prev : [...prev, item.location]
    );
    setActivity((act) => [
      {
        id: nextId("act"),
        kind: "stock_in",
        title: `Added ${item.name} (${item.quantity} ${item.unit})`,
        subtitle: `${item.location} · New tracked item`,
        itemId: newItem.id,
        quantityDelta: item.quantity,
        unitCost: item.lastCost,
        dateIso: new Date().toISOString(),
      },
      ...act,
    ]);
  }, []);

  const updateItem = useCallback(
    (id: string, patch: Partial<CustomerInventoryItem>) => {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...patch } : i))
      );
    },
    []
  );

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const recordPlacedOrder = useCallback(
    ({
      orderRef,
      itemsCount,
      totalAmount,
      note,
    }: {
      orderRef: string;
      itemsCount: number;
      totalAmount: number;
      note?: string;
    }) => {
      const now = new Date().toISOString();
      setOrders((prev) => [
        {
          id: nextId("ord"),
          receiptNumber: orderRef,
          dateIso: now,
          itemsCount,
          totalAmount,
          status: "Unpaid",
          synced: false,
        },
        ...prev,
      ]);
      setActivity((prev) => [
        {
          id: nextId("act"),
          kind: "receipt_sync",
          title: `Placed order ${orderRef} (${itemsCount} items)`,
          subtitle: note?.trim() || "Sent to Deskmate admin for confirmation",
          quantityDelta: itemsCount,
          dateIso: now,
        },
        ...prev,
      ]);
    },
    []
  );

  const scopedItems = useMemo(() => {
    if (selectedLocation === "all") return items;
    return items.filter((i) => i.location === selectedLocation);
  }, [items, selectedLocation]);

  const lowItems = useMemo(
    () => scopedItems.filter((i) => i.quantity <= i.reorderLevel),
    [scopedItems]
  );

  const stockHealthPct = useMemo(() => {
    if (scopedItems.length === 0) return 0;
    const healthy = scopedItems.length - lowItems.length;
    return Math.round((healthy / scopedItems.length) * 100);
  }, [scopedItems.length, lowItems.length]);

  const shortestRunwayItem = useMemo(() => {
    if (scopedItems.length === 0) return null;
    let best: { item: CustomerInventoryItem; days: number } | null = null;
    for (const item of scopedItems) {
      const days = estimateDaysLeft(item);
      if (!best || days < best.days) {
        best = { item, days };
      }
    }
    return best;
  }, [scopedItems]);

  const monthlySpend = useMemo(() => {
    if (!currentPeriod) return 0;
    return orders
      .filter((o) => {
        const d = new Date(o.dateIso);
        return (
          d.getMonth() === currentPeriod.month &&
          d.getFullYear() === currentPeriod.year
        );
      })
      .reduce((sum, o) => sum + o.totalAmount, 0);
  }, [orders, currentPeriod]);

  const currentMonthLabel = currentPeriod?.label ?? "This month";

  return (
    <CustomerPortalContext.Provider
      value={{
        profile,
        locations,
        items,
        activity,
        orders,
        searchQuery,
        setSearchQuery,
        selectedLocation,
        setSelectedLocation,
        lowItems,
        stockHealthPct,
        shortestRunwayItem,
        monthlySpend,
        currentMonthLabel,
        updateProfile,
        addLocation,
        removeLocation,
        logUsage,
        stockIn,
        addItem,
        updateItem,
        deleteItem,
        recordPlacedOrder,
      }}
    >
      {children}
    </CustomerPortalContext.Provider>
  );
}

export function useCustomerPortal() {
  const ctx = useContext(CustomerPortalContext);
  if (!ctx) {
    throw new Error(
      "useCustomerPortal must be used inside CustomerPortalProvider"
    );
  }
  return ctx;
}
