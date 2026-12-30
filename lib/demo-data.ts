export interface CatalogCategory {
  id: string;
  name: string;
  subtitle: string;
  itemCount: number;
  tag: string;
}

export interface FeaturedProduct {
  id: string;
  name: string;
  category: string;
  packSize: string;
  price: number;
  bulkPrice: string;
  stockStatus: "In stock" | "Low stock";
  badge?: string;
  accentTone: string;
  sku: string;
}

export const STORE_CATEGORIES: CatalogCategory[] = [
  {
    id: "paper-books",
    name: "Paper & exercise books",
    subtitle: "Double A 80gsm reams, 40 & 60-leaf books, executive notepads",
    itemCount: 38,
    tag: "Most ordered",
  },
  {
    id: "writing",
    name: "Pens, markers & highlighters",
    subtitle: "Ballpoint packs, whiteboard markers, fine-liners & refills",
    itemCount: 54,
    tag: "Packs of 12",
  },
  {
    id: "desk-tools",
    name: "Staplers, files & desk tools",
    subtitle: "Heavy-duty staplers, arch files, binders, erasers & scissors",
    itemCount: 41,
    tag: "Office ready",
  },
  {
    id: "print-ink",
    name: "Printers, ink & toner",
    subtitle: "Original HP & Canon cartridges, laser toners, photo paper",
    itemCount: 22,
    tag: "Bulk tiers",
  },
];

export const FEATURED_PRODUCTS: FeaturedProduct[] = [
  {
    id: "double-a-a4",
    name: "Double A A4 Copy Paper",
    category: "Paper & books",
    packSize: "500 sheets · 80gsm ream",
    price: 9200,
    bulkPrice: "From ₦8,600 (5+ reams)",
    stockStatus: "Low stock",
    badge: "Bestseller",
    accentTone: "from-[#EDE6D8] to-[#F7F3EA]",
    sku: "DM-PAP-080",
  },
  {
    id: "bic-cristal-12",
    name: "Bic Cristal Office Pens",
    category: "Writing instruments",
    packSize: "Pack of 12 · Blue / Black",
    price: 3600,
    bulkPrice: "From ₦3,200 (10+ packs)",
    stockStatus: "In stock",
    badge: "School staple",
    accentTone: "from-[#E6E4EE] to-[#F3F2F8]",
    sku: "DM-PEN-012",
  },
  {
    id: "hp-85a-toner",
    name: "HP 85A Black LaserJet Toner",
    category: "Ink & toner",
    packSize: "Single cartridge · CE285A",
    price: 48500,
    bulkPrice: "From ₦45,000 (3+ units)",
    stockStatus: "Low stock",
    badge: "Original",
    accentTone: "from-[#F2E3D9] to-[#FAF3EE]",
    sku: "DM-TON-085",
  },
  {
    id: "exercise-40-leaf",
    name: "40-Leaf Exercise Books",
    category: "Paper & books",
    packSize: "Pack of 20 · Ruled",
    price: 7800,
    bulkPrice: "From ₦7,100 (5+ packs)",
    stockStatus: "Low stock",
    accentTone: "from-[#ECE7DD] to-[#F8F5EE]",
    sku: "DM-EXB-040",
  },
  {
    id: "whiteboard-markers",
    name: "Whiteboard Markers Set",
    category: "Writing instruments",
    packSize: "Pack of 12 · Assorted",
    price: 6500,
    bulkPrice: "From ₦5,900 (6+ packs)",
    stockStatus: "Low stock",
    accentTone: "from-[#E7E9ED] to-[#F4F5F7]",
    sku: "DM-MRK-012",
  },
  {
    id: "kangaroo-stapler",
    name: "Heavy-Duty Desk Stapler",
    category: "Desk tools",
    packSize: "Unit + 1,000 staples",
    price: 5400,
    bulkPrice: "From ₦4,900 (5+ units)",
    stockStatus: "In stock",
    accentTone: "from-[#EFE8DF] to-[#FAF6EE]",
    sku: "DM-STP-010",
  },
];

export const ADMIN_CASH_DATA = [
  { month: "Jul", revenue: 3100000, expenses: 2150000 },
  { month: "Aug", revenue: 4320000, expenses: 2680000 },
  { month: "Sep", revenue: 5180000, expenses: 3190000 },
  { month: "Oct", revenue: 3420000, expenses: 2290000 },
  { month: "Nov", revenue: 3980000, expenses: 2510000 },
  { month: "Dec", revenue: 4820500, expenses: 3133325 },
];

export interface LowStockItem {
  id: string;
  name: string;
  sku: string;
  remaining: number;
  threshold: number;
  isLowest?: boolean;
}

export const LOW_STOCK_ITEMS: LowStockItem[] = [
  {
    id: "1",
    name: "HP 85A Black Toner",
    sku: "DM-TON-085",
    remaining: 2,
    threshold: 5,
    isLowest: true,
  },
  {
    id: "2",
    name: "Whiteboard Markers (Pack of 12)",
    sku: "DM-MRK-012",
    remaining: 3,
    threshold: 5,
  },
  {
    id: "3",
    name: "Double A A4 Paper (Ream)",
    sku: "DM-PAP-080",
    remaining: 4,
    threshold: 5,
  },
  {
    id: "4",
    name: "40-Leaf Exercise Books (Pack)",
    sku: "DM-EXB-040",
    remaining: 5,
    threshold: 5,
  },
];

export interface RecentSale {
  receipt: string;
  customer: string;
  status: "Paid" | "Balance ₦35k";
  amount: number;
  date: string;
}

export const RECENT_SALES: RecentSale[] = [
  {
    receipt: "DM-2026-0148",
    customer: "Corona Schools, Victoria Island",
    status: "Paid",
    amount: 412000,
    date: "Today, 09:14",
  },
  {
    receipt: "DM-2026-0147",
    customer: "Greensprings School, Lekki",
    status: "Balance ₦35k",
    amount: 248000,
    date: "Yesterday",
  },
  {
    receipt: "DM-2026-0146",
    customer: "Paystack Office Operations",
    status: "Paid",
    amount: 186400,
    date: "27 Dec",
  },
  {
    receipt: "DM-2026-0145",
    customer: "Walk-in Customer (Ikeja)",
    status: "Paid",
    amount: 34200,
    date: "26 Dec",
  },
];

export interface AuditEntry {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: "sale" | "inventory" | "settings";
}

export const AUDIT_LOG: AuditEntry[] = [
  {
    id: "a1",
    title: "Recorded sale DM-2026-0148",
    detail: "Synced 14 items to Corona Schools inventory",
    time: "09:14",
    type: "sale",
  },
  {
    id: "a2",
    title: "Saved 6 inventory sheet edits",
    detail: "Updated Bic Cristal & Stapler pack prices",
    time: "Yesterday",
    type: "inventory",
  },
  {
    id: "a3",
    title: "Set default low-stock level to 5",
    detail: "Store settings · Resend daily digest active",
    time: "26 Dec",
    type: "settings",
  },
];
