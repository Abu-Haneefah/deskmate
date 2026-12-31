"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Download,
  ImagePlus,
  PackagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { SeededBundlesEditor } from "@/components/admin/SeededBundlesEditor";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { uploadProductImageToCloudinary } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

interface SheetRow {
  id: string;
  sku: string;
  name: string;
  packSize: string;
  piecesPerPack: number;
  category: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  threshold: number;
  published: boolean;
  image?: string;
}

const DEFAULT_ROW_IMAGES: Record<string, string> = {
  r1: "/images/prod-a4-paper.jpg",
  r2: "/images/prod-bic-pens.jpg",
  r4: "/images/prod-exercise-books.jpg",
  r6: "/images/prod-stapler.jpg",
};

const INITIAL_ROWS: SheetRow[] = [
  {
    id: "r1",
    sku: "DM-PAP-080-RM",
    name: "Double A A4 Copy Paper",
    packSize: "Ream (500 sheets)",
    piecesPerPack: 500,
    category: "Paper & books",
    costPrice: 6800,
    sellingPrice: 9500,
    quantity: 4,
    threshold: 5,
    published: true,
    image: "/images/prod-a4-paper.jpg",
  },
  {
    id: "r2",
    sku: "DM-PEN-050-BX",
    name: "Bic Cristal Ballpoint Pens",
    packSize: "Pack of 50",
    piecesPerPack: 50,
    category: "Writing",
    costPrice: 2900,
    sellingPrice: 4200,
    quantity: 34,
    threshold: 8,
    published: true,
    image: "/images/prod-bic-pens.jpg",
  },
  {
    id: "r3",
    sku: "DM-TON-085-UN",
    name: "HP 85A Black LaserJet Toner",
    packSize: "Single cartridge",
    piecesPerPack: 1,
    category: "Printing",
    costPrice: 34000,
    sellingPrice: 48500,
    quantity: 2,
    threshold: 5,
    published: true,
  },
  {
    id: "r4",
    sku: "DM-EXB-040-PK",
    name: "40-Leaf Exercise Books",
    packSize: "Pack of 12",
    piecesPerPack: 12,
    category: "Paper & books",
    costPrice: 2400,
    sellingPrice: 3600,
    quantity: 5,
    threshold: 5,
    published: true,
    image: "/images/prod-exercise-books.jpg",
  },
  {
    id: "r5",
    sku: "DM-MRK-012-AS",
    name: "Whiteboard Markers Set",
    packSize: "Pack of 12",
    piecesPerPack: 12,
    category: "Writing",
    costPrice: 4200,
    sellingPrice: 6500,
    quantity: 3,
    threshold: 5,
    published: true,
  },
  {
    id: "r6",
    sku: "DM-STP-010-UN",
    name: "Heavy-Duty Metal Stapler",
    packSize: "Unit + 1,000 staples",
    piecesPerPack: 1,
    category: "Desk & office",
    costPrice: 7800,
    sellingPrice: 11800,
    quantity: 16,
    threshold: 4,
    published: true,
    image: "/images/prod-stapler.jpg",
  },
];

const INVENTORY_STORAGE_KEY = "deskmate-inventory-v1";

export default function AdminProductsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [savedRows, setSavedRows] = useState<SheetRow[]>(INITIAL_ROWS);
  const [draftRows, setDraftRows] = useState<SheetRow[]>(INITIAL_ROWS);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"sheet" | "bundles" | "categories">("sheet");
  const [dbCategories, setDbCategories] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);

  // Restock modal state
  const [restockRow, setRestockRow] = useState<SheetRow | null>(null);
  const [restockQty, setRestockQty] = useState("10");
  const [restockCost, setRestockCost] = useState("");
  const [restockNote, setRestockNote] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(INVENTORY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SheetRow[];
          if (Array.isArray(parsed)) {
            setSavedRows(parsed);
            setDraftRows(parsed);
          }
        }
      } catch {
        // Keep starter inventory
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const persistInventory = (next: SheetRow[]) => {
    setSavedRows(next);
    setDraftRows(next);
    try {
      window.localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  // New product form state
  const [newName, setNewName] = useState("");
  const [newPack, setNewPack] = useState("Pack of 12");
  const [newPiecesPerPack, setNewPiecesPerPack] = useState("12");
  const [newCategory, setNewCategory] = useState("Writing");
  const [newCustomCategory, setNewCustomCategory] = useState("");
  const [newCost, setNewCost] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newQty, setNewQty] = useState("10");
  const [uploading, setUploading] = useState(false);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);

  // Edit modal state
  const [editRow, setEditRow] = useState<SheetRow | null>(null);
  const [editCustomCategory, setEditCustomCategory] = useState("");
  const [editUploadingImage, setEditUploadingImage] = useState(false);

  const categoryOptions = useMemo(() => {
    const builtIn = [
      "Writing",
      "Paper & books",
      "Desk & office",
      "Printing",
      "School essentials",
    ];
    const all = new Set<string>(builtIn);
    for (const name of dbCategories) {
      if (name.trim()) all.add(name.trim());
    }
    for (const r of draftRows) {
      if (r.category.trim()) all.add(r.category.trim());
    }
    return [
      ...Array.from(all).map((cat) => ({ value: cat, label: cat })),
      { value: "__custom__", label: "+ Custom category…" },
    ];
  }, [draftRows, dbCategories]);

  const openEditModal = (row: SheetRow) => {
    setEditRow({
      ...row,
      piecesPerPack: row.piecesPerPack ?? 1,
      image: row.image ?? DEFAULT_ROW_IMAGES[row.id],
    });
    setEditCustomCategory("");
  };

  const handleEditImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editRow) return;

    setEditUploadingImage(true);
    try {
      let nextUrl = "";
      try {
        const uploaded = await uploadProductImageToCloudinary(file);
        nextUrl = uploaded.secure_url;
      } catch {
        // Fallback local preview when Cloudinary preset isn't configured
        nextUrl = URL.createObjectURL(file);
      }
      setEditRow((prev) => (prev ? { ...prev, image: nextUrl } : prev));
      toast({
        title: "Image updated",
        description: "Click Save changes to keep the new product image.",
        variant: "info",
      });
    } finally {
      setEditUploadingImage(false);
    }
  };

  const handleSaveEditModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow) return;
    const resolvedCategory =
      editRow.category === "__custom__"
        ? editCustomCategory.trim() || "General"
        : editRow.category;
    const cleaned: SheetRow = {
      ...editRow,
      category: resolvedCategory,
      name: editRow.name.trim() || "Untitled product",
      sku: editRow.sku.trim() || "DM-ITEM",
      packSize: editRow.packSize.trim() || "Unit",
      piecesPerPack: Math.max(1, Math.floor(Number(editRow.piecesPerPack) || 1)),
      costPrice: Math.max(0, Number(editRow.costPrice) || 0),
      sellingPrice: Math.max(0, Number(editRow.sellingPrice) || 0),
      quantity: Math.max(0, Math.floor(Number(editRow.quantity) || 0)),
      threshold: Math.max(0, Math.floor(Number(editRow.threshold) || 0)),
    };

    const nextRows = draftRows.map((r) => (r.id === cleaned.id ? cleaned : r));
    persistInventory(nextRows);
    toast({
      title: "Inventory updated",
      description: `${cleaned.name} saved successfully.`,
      variant: "copper",
    });
    setEditRow(null);
  };

  const dirtyIds = useMemo(() => {
    const dirty = new Set<string>();
    for (const draft of draftRows) {
      const orig = savedRows.find((r) => r.id === draft.id);
      if (!orig || JSON.stringify(orig) !== JSON.stringify(draft)) {
        dirty.add(draft.id);
      }
    }
    return dirty;
  }, [draftRows, savedRows]);

  const filteredRows = draftRows.filter((row) =>
    `${row.name} ${row.sku} ${row.category} ${row.packSize}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const updateCell = <K extends keyof SheetRow>(
    id: string,
    key: K,
    value: SheetRow[K]
  ) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [key]: value } : row))
    );
  };

  const handleSaveChanges = async () => {
    const ok = await confirm({
      title: "Save inventory sheet edits?",
      description:
        "All staged price, stock, and publish changes will be written to the catalog and recorded in the admin audit log.",
      summary: [
        { label: "Modified rows", value: `${dirtyIds.size} items` },
        { label: "Audit log", value: "Action will be recorded" },
      ],
      confirmLabel: "Save changes",
    });
    if (ok) {
      persistInventory(draftRows);
      toast({
        title: "Inventory saved",
        description: `${dirtyIds.size} ${dirtyIds.size === 1 ? "item" : "items"} updated.`,
        variant: "copper",
      });
    }
  };

  const openRestockModal = (row: SheetRow) => {
    setRestockRow(row);
    setRestockQty("10");
    setRestockCost(String(row.costPrice));
    setRestockNote("");
  };

  const handleConfirmRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockRow) return;

    const addQty = Math.max(1, Math.floor(Number(restockQty) || 0));
    const unitCost =
      restockCost.trim() === ""
        ? restockRow.costPrice
        : Math.max(0, Number(restockCost) || 0);
    const nextQty = restockRow.quantity + addQty;

    const ok = await confirm({
      title: `Restock "${restockRow.name}"?`,
      description:
        "This adds stock immediately and updates the item's latest unit cost.",
      summary: [
        { label: "SKU", value: restockRow.sku },
        { label: "Adding", value: `+${addQty} units` },
        { label: "New stock", value: `${nextQty} units` },
        { label: "Unit cost", value: `₦${unitCost.toLocaleString("en-NG")}` },
        ...(restockNote.trim()
          ? [{ label: "Note", value: restockNote.trim() }]
          : []),
      ],
      confirmLabel: "Confirm restock",
    });

    if (!ok) return;

    const nextRows = draftRows.map((r) =>
      r.id === restockRow.id
        ? { ...r, quantity: r.quantity + addQty, costPrice: unitCost }
        : r
    );
    persistInventory(nextRows);
    toast({
      title: "Stock replenished",
      description: `Added +${addQty} to ${restockRow.name} (now ${nextQty}).`,
      variant: "copper",
    });
    setRestockRow(null);
  };

  const handleDeleteRow = async (row: SheetRow) => {
    const ok = await confirm({
      title: `Delete "${row.name}"?`,
      description:
        "This removes the inventory item from your sheet. Make sure it isn't needed in active orders or bundles.",
      summary: [
        { label: "SKU", value: row.sku },
        { label: "Pack size", value: row.packSize },
        { label: "Current stock", value: `${row.quantity} units` },
      ],
      confirmLabel: "Delete item",
      variant: "danger",
    });

    if (ok) {
      persistInventory(savedRows.filter((r) => r.id !== row.id));
      setDraftRows((prev) => prev.filter((r) => r.id !== row.id));
      toast({
        title: "Inventory item deleted",
        description: `${row.name} (${row.sku}) was removed.`,
        variant: "info",
      });
    }
  };

  const handleDiscard = async () => {
    const ok = await confirm({
      title: "Discard staged edits?",
      description:
        "All unsaved changes in the inventory sheet will revert to the last saved values.",
      summary: [{ label: "Unsaved rows", value: `${dirtyIds.size} items` }],
      confirmLabel: "Discard changes",
      variant: "danger",
    });
    if (ok) {
      setDraftRows(savedRows);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "SKU",
      "Name",
      "Pack Size",
      "Category",
      "Cost Price (NGN)",
      "Selling Price (NGN)",
      "Quantity",
      "Low Stock Threshold",
      "Published",
    ];
    const lines = draftRows.map((r) =>
      [
        r.sku,
        `"${r.name}"`,
        `"${r.packSize}"`,
        `"${r.category}"`,
        r.costPrice,
        r.sellingPrice,
        r.quantity,
        r.threshold,
        r.published,
      ].join(",")
    );
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deskmate-inventory.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const nextUrls: string[] = [];
      for (const file of files) {
        try {
          const uploaded = await uploadProductImageToCloudinary(file);
          nextUrls.push(uploaded.secure_url);
        } catch {
          // Graceful local object URL preview when Cloudinary preset isn't configured yet
          nextUrls.push(URL.createObjectURL(file));
        }
      }
      setImagePreviewUrls((prev) => [...prev, ...nextUrls]);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Math.max(0, Number(newCost) || 0);
    const price = Math.max(0, Number(newPrice) || 0);
    const qty = Math.max(0, Number(newQty) || 0);
    const pcs = Math.max(1, Math.floor(Number(newPiecesPerPack) || 1));
    const resolvedCategory =
      newCategory === "__custom__"
        ? newCustomCategory.trim() || "General"
        : newCategory;

    const ok = await confirm({
      title: "Add new product?",
      description:
        "This item will be added to the inventory sheet and made ready for publishing on the storefront.",
      summary: [
        { label: "Product", value: newName || "Untitled item" },
        { label: "Category", value: resolvedCategory },
        { label: "Pack size", value: `${newPack} (${pcs} pcs/pack)` },
        { label: "Selling price", value: `₦${price.toLocaleString("en-NG")}` },
        { label: "Images attached", value: `${imagePreviewUrls.length}` },
      ],
      confirmLabel: "Create product",
    });

    if (!ok) return;

    const created: SheetRow = {
      id: `r-${Date.now()}`,
      sku: `DM-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: newName,
      packSize: newPack,
      piecesPerPack: pcs,
      category: resolvedCategory,
      costPrice: cost,
      sellingPrice: price,
      quantity: qty,
      threshold: 5,
      published: true,
      image: imagePreviewUrls[0],
    };

    persistInventory([created, ...savedRows]);
    setNewName("");
    setNewCustomCategory("");
    setNewCost("");
    setNewPrice("");
    setImagePreviewUrls([]);
    setShowAddModal(false);
    toast({
      title: "Product created",
      description: `${created.name} added to inventory.`,
      variant: "copper",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Products &amp;{" "}
            <span className="italic font-normal text-copper">inventory</span>
          </>
        }
        description="Edit prices, pack sizes, and stock inline. Changes are staged until you confirm and save."
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-xs font-semibold text-ink transition-colors hover:bg-surface-low cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-copper" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-4 w-4 text-light-copper" />
              Add product
            </button>
          </>
        }
      />

      {/* Tab switcher: Inventory sheet vs Bundles */}
      <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/70 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("sheet")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            activeTab === "sheet"
              ? "bg-ink text-white"
              : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
          )}
        >
          Inventory sheet ({draftRows.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bundles")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            activeTab === "bundles"
              ? "bg-ink text-white"
              : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
          )}
        >
          Bundles
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            activeTab === "categories"
              ? "bg-ink text-white"
              : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
          )}
        >
          Categories
        </button>
      </div>

      {activeTab === "bundles" ? (
        <SeededBundlesEditor />
      ) : activeTab === "categories" ? (
        <CategoriesManager onCategoriesChange={setDbCategories} />
      ) : (
        <>
          {/* Search & Staged Status Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, SKU, or category..."
            className="h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-9 pr-3 text-xs text-graphite outline-none focus:border-ink"
          />
        </div>

        <AnimatePresence>
          {dirtyIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-center gap-2 rounded-xl border border-copper/40 bg-copper-tint/80 px-3 py-2"
            >
              <span className="text-xs font-semibold text-on-copper-tint tabular-nums">
                {dirtyIds.size} unsaved {dirtyIds.size === 1 ? "row" : "rows"}
              </span>
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-copper/30 bg-white px-2.5 text-[11px] font-semibold text-ink hover:bg-surface-low cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Discard
              </button>
              <button
                type="button"
                onClick={handleSaveChanges}
                className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-ink px-3 text-[11px] font-semibold text-white hover:bg-deep-ink cursor-pointer"
              >
                <Save className="h-3 w-3 text-light-copper" />
                Save changes
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Excel-Style Editable Sheet */}
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low/80 text-[11px] font-semibold uppercase tracking-[0.05em] text-slate">
                <th className="px-4 py-3">SKU</th>
                <th className="px-3 py-3">Product name</th>
                <th className="px-3 py-3">Pack size</th>
                <th className="px-3 py-3 text-right">Pcs / pack</th>
                <th className="px-3 py-3 text-right">Cost (₦)</th>
                <th className="px-3 py-3 text-right">Price (₦)</th>
                <th className="px-3 py-3 text-right">Margin</th>
                <th className="px-3 py-3 text-right">Qty</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-3 py-3 text-center">Published</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {filteredRows.map((row) => {
                const isDirty = dirtyIds.has(row.id);
                const isLow = row.quantity <= row.threshold;
                const margin =
                  row.sellingPrice > 0
                    ? ((row.sellingPrice - row.costPrice) / row.sellingPrice) * 100
                    : 0;

                return (
                  <tr
                    key={row.id}
                    className={cn(
                      "transition-colors",
                      isDirty ? "bg-copper-tint/35" : "hover:bg-surface-low/40"
                    )}
                  >
                    <td className="px-4 py-2.5 font-semibold text-slate tabular-nums">
                      {row.sku}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => updateCell(row.id, "name", e.target.value)}
                        className="h-8 w-full min-w-[180px] rounded-[6px] border border-transparent bg-transparent px-2 font-semibold text-ink outline-none focus:border-copper focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.packSize}
                        onChange={(e) => updateCell(row.id, "packSize", e.target.value)}
                        className="h-8 w-full min-w-[130px] rounded-[6px] border border-transparent bg-transparent px-2 text-graphite outline-none focus:border-copper focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={1}
                        value={row.piecesPerPack ?? 1}
                        onChange={(e) =>
                          updateCell(
                            row.id,
                            "piecesPerPack",
                            Math.max(1, Math.floor(Number(e.target.value) || 1))
                          )
                        }
                        title="Pieces per pack (e.g. 15, 24, 50, 90)"
                        className="h-8 w-16 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-medium text-copper tabular-nums outline-none focus:border-copper focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        value={row.costPrice}
                        onChange={(e) =>
                          updateCell(row.id, "costPrice", Number(e.target.value) || 0)
                        }
                        className="h-8 w-24 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-medium text-graphite tabular-nums outline-none focus:border-copper focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        value={row.sellingPrice}
                        onChange={(e) =>
                          updateCell(
                            row.id,
                            "sellingPrice",
                            Number(e.target.value) || 0
                          )
                        }
                        className="h-8 w-24 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-semibold text-ink tabular-nums outline-none focus:border-copper focus:bg-white"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-slate tabular-nums">
                      {margin.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        value={row.quantity}
                        onChange={(e) =>
                          updateCell(row.id, "quantity", Number(e.target.value) || 0)
                        }
                        className={cn(
                          "h-8 w-16 rounded-[6px] border border-transparent bg-transparent px-2 text-right font-semibold tabular-nums outline-none focus:border-copper focus:bg-white",
                          isLow ? "text-on-copper-tint" : "text-ink"
                        )}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Badge variant={isLow ? "copper" : "success"}>
                        {isLow ? "Low" : "Healthy"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={row.published}
                        onChange={(e) =>
                          updateCell(row.id, "published", e.target.checked)
                        }
                        aria-label={`Publish ${row.name}`}
                        className="h-4 w-4 accent-ink cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          aria-label={`Edit ${row.name}`}
                          title="Edit inventory item"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-low hover:text-copper cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openRestockModal(row)}
                          aria-label={`Restock ${row.name}`}
                          title="Restock item"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-copper transition-colors hover:bg-copper-tint hover:text-ink cursor-pointer"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row)}
                          aria-label={`Delete ${row.name}`}
                          title="Delete inventory item"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate transition-colors hover:bg-error-container hover:text-error cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Edit Inventory Item Modal */}
      <AnimatePresence>
        {editRow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditRow(null)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleSaveEditModal}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-3xl font-semibold text-ink">
                    Edit <span className="italic font-normal text-copper">inventory</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-slate">
                    {editRow.sku} · Changes save immediately to your sheet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditRow(null)}
                  aria-label="Close edit modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Current Product Image & Replace Control */}
              <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-low/50 p-3.5 sm:flex-row sm:items-center">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest">
                  {editRow.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={editRow.image}
                      alt={editRow.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] text-slate">
                      <ImagePlus className="h-5 w-5 text-copper/70" />
                      <span>No image</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-ink">Product image</p>
                    <p className="text-[11px] text-slate">
                      Preview the current photo or upload a replacement.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-lowest px-3 text-[11px] font-semibold text-ink transition-colors hover:border-copper hover:text-copper">
                      <ImagePlus className="h-3.5 w-3.5 text-copper" />
                      <span>
                        {editUploadingImage
                          ? "Uploading…"
                          : editRow.image
                            ? "Change image"
                            : "Upload image"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEditImagePick}
                        className="sr-only"
                      />
                    </label>
                    {editRow.image && (
                      <button
                        type="button"
                        onClick={() => setEditRow({ ...editRow, image: undefined })}
                        className="inline-flex h-8 items-center rounded-[8px] border border-error/25 bg-surface-lowest px-2.5 text-[11px] font-semibold text-error hover:bg-error-container/50 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Product name
                  </label>
                  <input
                    required
                    value={editRow.name}
                    onChange={(e) => setEditRow({ ...editRow, name: e.target.value })}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    SKU
                  </label>
                  <input
                    required
                    value={editRow.sku}
                    onChange={(e) => setEditRow({ ...editRow, sku: e.target.value })}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Category
                  </label>
                  <Select
                    value={editRow.category}
                    onChange={(val) => setEditRow({ ...editRow, category: val })}
                    className="mt-1"
                    options={categoryOptions}
                  />
                  {editRow.category === "__custom__" && (
                    <input
                      required
                      value={editCustomCategory}
                      onChange={(e) => setEditCustomCategory(e.target.value)}
                      placeholder="e.g. Art & craft, Lab supplies"
                      className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Pack size label
                  </label>
                  <input
                    required
                    value={editRow.packSize}
                    onChange={(e) => setEditRow({ ...editRow, packSize: e.target.value })}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Pieces per pack
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={editRow.piecesPerPack}
                    onChange={(e) =>
                      setEditRow({
                        ...editRow,
                        piecesPerPack: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                      })
                    }
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Cost price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editRow.costPrice}
                    onChange={(e) =>
                      setEditRow({ ...editRow, costPrice: Number(e.target.value) || 0 })
                    }
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Selling price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editRow.sellingPrice}
                    onChange={(e) =>
                      setEditRow({ ...editRow, sellingPrice: Number(e.target.value) || 0 })
                    }
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Stock quantity
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editRow.quantity}
                    onChange={(e) =>
                      setEditRow({ ...editRow, quantity: Number(e.target.value) || 0 })
                    }
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Low-stock threshold
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editRow.threshold}
                    onChange={(e) =>
                      setEditRow({ ...editRow, threshold: Number(e.target.value) || 0 })
                    }
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-low/50 px-3.5 py-2.5 text-xs cursor-pointer">
                <span className="font-semibold text-ink">Published on storefront</span>
                <input
                  type="checkbox"
                  checked={editRow.published}
                  onChange={(e) =>
                    setEditRow({ ...editRow, published: e.target.checked })
                  }
                  className="h-4 w-4 accent-ink cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditRow(null)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-light-copper" />
                  Save changes
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Restock Modal */}
      <AnimatePresence>
        {restockRow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRestockRow(null)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleConfirmRestock}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-3xl font-semibold text-ink">
                    Restock <span className="italic font-normal text-copper">item</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-slate">
                    {restockRow.name} · {restockRow.sku}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRestockRow(null)}
                  aria-label="Close restock modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-low/60 px-4 py-3 text-xs">
                <div>
                  <p className="text-slate">Current stock</p>
                  <p className="mt-0.5 text-base font-semibold text-ink tabular-nums">
                    {restockRow.quantity} units
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate">After restock</p>
                  <p className="mt-0.5 text-base font-semibold text-copper tabular-nums">
                    {restockRow.quantity + Math.max(0, Math.floor(Number(restockQty) || 0))} units
                  </p>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Quantity to add
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={restockQty}
                    onChange={(e) => setRestockQty(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Unit cost (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={restockCost}
                    onChange={(e) => setRestockCost(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={restockNote}
                    onChange={(e) => setRestockNote(e.target.value)}
                    placeholder="e.g. Supplier delivery batch #42"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockRow(null)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
                >
                  <PackagePlus className="h-3.5 w-3.5 text-light-copper" />
                  Confirm restock
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Add Product Modal with Cloudinary Upload */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleCreateProduct}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 w-full max-w-lg rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Add new product
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Product name
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Staedtler Highlighter Pack"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Pack size label
                  </label>
                  <input
                    required
                    value={newPack}
                    onChange={(e) => setNewPack(e.target.value)}
                    placeholder="e.g. Pack of 24"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Pieces per pack
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={newPiecesPerPack}
                    onChange={(e) => setNewPiecesPerPack(e.target.value)}
                    placeholder="e.g. 15, 24, 50, 90"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Category
                  </label>
                  <Select
                    value={newCategory}
                    onChange={setNewCategory}
                    className="mt-1"
                    options={categoryOptions}
                  />
                  {newCategory === "__custom__" && (
                    <input
                      required
                      value={newCustomCategory}
                      onChange={(e) => setNewCustomCategory(e.target.value)}
                      placeholder="e.g. Art & craft, Lab supplies"
                      className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Cost price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Selling price (₦)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Opening stock quantity
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
              </div>

              {/* Cloudinary Image Upload */}
              <div>
                <label className="block text-xs font-semibold text-graphite">
                  Product images (Cloudinary)
                </label>
                <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface-low/60 px-4 py-5 text-xs font-medium text-on-surface-variant transition-colors hover:border-copper/50 hover:text-ink">
                  <ImagePlus className="h-4 w-4 text-copper" />
                  <span>
                    {uploading
                      ? "Uploading to Cloudinary..."
                      : "Click to upload one or more images"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagePick}
                    className="sr-only"
                  />
                </label>

                {imagePreviewUrls.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {imagePreviewUrls.map((url) => (
                      <div
                        key={url}
                        className="h-14 w-14 overflow-hidden rounded-lg border border-outline-variant bg-surface-low"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt="Product preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
                >
                  Create product
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
