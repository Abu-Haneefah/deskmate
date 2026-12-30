"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getEffectiveUnitPrice, type ProductTier } from "@/lib/catalog";
import { trackEvent } from "@/lib/track";
import { OrderListDrawer } from "./OrderListDrawer";

export interface OrderListItem {
  id: string; // variant/option id or bundle id
  name: string;
  packSize: string;
  basePrice: number;
  tiers: ProductTier[];
  quantity: number;
}

interface AddOrderItemInput {
  id: string;
  name: string;
  packSize: string;
  basePrice: number;
  tiers?: ProductTier[];
  quantity?: number;
}

interface OrderListContextValue {
  items: OrderListItem[];
  totalCount: number;
  estimatedTotal: number;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: AddOrderItemInput) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearList: () => void;
}

const STORAGE_KEY = "deskmate-order-list-v1";
const OrderListContext = createContext<OrderListContextValue | null>(null);

export function OrderListProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderListItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as OrderListItem[];
          if (Array.isArray(parsed)) setItems(parsed);
        }
      } catch {
        // Ignore invalid local storage state
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((input: AddOrderItemInput) => {
    const qtyToAdd = Math.max(1, input.quantity ?? 1);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === input.id);
      if (existing) {
        return prev.map((i) =>
          i.id === input.id ? { ...i, quantity: i.quantity + qtyToAdd } : i
        );
      }
      return [
        ...prev,
        {
          id: input.id,
          name: input.name,
          packSize: input.packSize,
          basePrice: input.basePrice,
          tiers: input.tiers ?? [],
          quantity: qtyToAdd,
        },
      ];
    });
    trackEvent({
      eventType: "add_to_order_list",
      metadata: { item: input.name, packSize: input.packSize, quantity: qtyToAdd },
    });
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity } : i))
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearList = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const estimatedTotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        const unit = getEffectiveUnitPrice(item.basePrice, item.tiers, item.quantity);
        return sum + unit * item.quantity;
      }, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalCount,
      estimatedTotal,
      isOpen,
      openDrawer: () => setIsOpen(true),
      closeDrawer: () => setIsOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearList,
    }),
    [items, totalCount, estimatedTotal, isOpen, addItem, updateQuantity, removeItem, clearList]
  );

  return (
    <OrderListContext.Provider value={value}>
      {children}
      <OrderListDrawer />
    </OrderListContext.Provider>
  );
}

export function useOrderList() {
  const ctx = useContext(OrderListContext);
  if (!ctx) {
    throw new Error("useOrderList must be used within OrderListProvider");
  }
  return ctx;
}
