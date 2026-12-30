"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PackageCheck, Plus, Save, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { CATALOG_BUNDLES, type CatalogBundle } from "@/lib/catalog";
import { formatNaira } from "@/lib/format";
import { MOTION } from "@/config/motion";

export interface EditableBundle extends CatalogBundle {
  published: boolean;
}

const STORAGE_KEY = "deskmate-bundles-v1";

export function SeededBundlesEditor() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [bundles, setBundles] = useState<EditableBundle[]>(
    CATALOG_BUNDLES.map((b) => ({ ...b, published: true }))
  );
  const [showCreate, setShowCreate] = useState(false);

  // Create modal state
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<string>("office");
  const [customType, setCustomType] = useState("");
  const [newIdealFor, setNewIdealFor] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newRegularValue, setNewRegularValue] = useState("");
  const [newItems, setNewItems] = useState<Array<{ name: string; quantity: string }>>([
    { name: "", quantity: "1 pack" },
  ]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as EditableBundle[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBundles(parsed);
          }
        }
      } catch {
        // Keep seeded bundles
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const persistBundles = (next: EditableBundle[]) => {
    setBundles(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const updateBundle = <K extends keyof EditableBundle>(
    id: string,
    key: K,
    value: EditableBundle[K]
  ) => {
    setBundles((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [key]: value } : b))
    );
  };

  const handleSaveBundle = async (bundle: EditableBundle) => {
    const ok = await confirm({
      title: "Save bundle changes?",
      description:
        "Updates to this starter bundle will be saved and ready for the storefront.",
      summary: [
        { label: "Bundle", value: bundle.name },
        { label: "Price", value: formatNaira(bundle.price) },
        { label: "Status", value: bundle.published ? "Published" : "Hidden" },
      ],
      confirmLabel: "Save bundle",
    });

    if (ok) {
      persistBundles(bundles);
      toast({
        title: "Bundle saved",
        description: `${bundle.name} updated successfully.`,
        variant: "copper",
      });
    }
  };

  const handleDeleteBundle = async (bundle: EditableBundle) => {
    const ok = await confirm({
      title: `Delete "${bundle.name}"?`,
      description:
        "This removes the bundle from your catalog. You can always create a new one later.",
      summary: [{ label: "Bundle price", value: formatNaira(bundle.price) }],
      confirmLabel: "Delete bundle",
      variant: "danger",
    });

    if (ok) {
      persistBundles(bundles.filter((b) => b.id !== bundle.id));
      toast({
        title: "Bundle deleted",
        description: `${bundle.name} was removed.`,
        variant: "info",
      });
    }
  };

  const handleCreateBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = newItems.filter((i) => i.name.trim().length > 0);
    const price = Math.max(0, Number(newPrice) || 0);
    const regularValue = Math.max(price, Number(newRegularValue) || price);

    const resolvedType =
      newType === "custom" ? customType.trim().toLowerCase() || "custom" : newType;
    const typeLabel =
      resolvedType === "office"
        ? "Office pack"
        : resolvedType === "school"
        ? "School pack"
        : resolvedType === "individual"
        ? "Individual pack"
        : `${resolvedType.charAt(0).toUpperCase()}${resolvedType.slice(1)} pack`;

    const ok = await confirm({
      title: "Create new bundle?",
      description:
        "This bundle will be added alongside your existing packs and published immediately.",
      summary: [
        { label: "Title", value: newName },
        { label: "Type", value: typeLabel },
        { label: "Price", value: formatNaira(price) },
        { label: "Items included", value: `${cleanedItems.length}` },
      ],
      confirmLabel: "Create bundle",
    });

    if (!ok) return;

    const slug = newName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const created: EditableBundle = {
      id: `bundle-${Date.now()}`,
      slug: slug || `bundle-${Date.now()}`,
      name: newName.trim(),
      bundleType: resolvedType,
      description: newDescription.trim(),
      idealFor: newIdealFor.trim() || typeLabel,
      regularValue,
      price,
      items: cleanedItems.length > 0 ? cleanedItems : [{ name: "Custom stationery pack", quantity: "1 set" }],
      published: true,
    };

    persistBundles([created, ...bundles]);
    setNewName("");
    setCustomType("");
    setNewDescription("");
    setNewIdealFor("");
    setNewPrice("");
    setNewRegularValue("");
    setNewItems([{ name: "", quantity: "1 pack" }]);
    setShowCreate(false);
    toast({
      title: "Bundle created",
      description: `${created.name} is now live in your bundles list.`,
      variant: "copper",
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-on-surface-variant">
            Edit your existing starter packs or create new custom bundles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
        >
          <Plus className="h-4 w-4 text-light-copper" />
          Create bundle
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {bundles.map((bundle) => {
          const savings = Math.max(0, bundle.regularValue - bundle.price);

          return (
            <div
              key={bundle.id}
              className="flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <PackageCheck className="h-4 w-4 shrink-0 text-copper" />
                    <Select
                      value={
                        ["office", "school", "individual"].includes(bundle.bundleType)
                          ? bundle.bundleType
                          : "custom"
                      }
                      onChange={(val) =>
                        updateBundle(
                          bundle.id,
                          "bundleType",
                          val === "custom" ? "custom" : val
                        )
                      }
                      className="w-40"
                      triggerClassName="h-8 text-[11px]"
                      options={[
                        { value: "office", label: "Office pack" },
                        { value: "school", label: "School pack" },
                        { value: "individual", label: "Individual pack" },
                        { value: "custom", label: "Custom type…" },
                      ]}
                    />
                    {!["office", "school", "individual"].includes(bundle.bundleType) && (
                      <input
                        value={bundle.bundleType === "custom" ? "" : bundle.bundleType}
                        onChange={(e) =>
                          updateBundle(bundle.id, "bundleType", e.target.value)
                        }
                        placeholder="Custom label"
                        className="h-8 w-32 rounded-[8px] border border-copper/45 bg-ivory/60 px-2.5 text-[11px] font-medium text-ink outline-none focus:border-ink"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface-variant cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bundle.published}
                        onChange={(e) =>
                          updateBundle(bundle.id, "published", e.target.checked)
                        }
                        className="h-4 w-4 accent-ink"
                      />
                      Published
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteBundle(bundle)}
                      aria-label={`Delete ${bundle.name}`}
                      className="rounded-md p-1 text-slate transition-colors hover:bg-error-container hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate">
                    Bundle title
                  </label>
                  <input
                    value={bundle.name}
                    onChange={(e) => updateBundle(bundle.id, "name", e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 font-serif text-xl font-semibold text-ink outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={bundle.description}
                    onChange={(e) =>
                      updateBundle(bundle.id, "description", e.target.value)
                    }
                    className="mt-1 w-full rounded-[10px] border border-outline-variant p-3 text-xs leading-relaxed text-graphite outline-none focus:border-ink"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate">
                      Bundle price (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={bundle.price}
                      onChange={(e) =>
                        updateBundle(bundle.id, "price", Number(e.target.value) || 0)
                      }
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm font-semibold text-ink tabular-nums outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate">
                      Regular value (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={bundle.regularValue}
                      onChange={(e) =>
                        updateBundle(
                          bundle.id,
                          "regularValue",
                          Number(e.target.value) || 0
                        )
                      }
                      className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm text-graphite tabular-nums outline-none focus:border-ink"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-outline-variant/70 bg-surface-low/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate">
                      Included items
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateBundle(bundle.id, "items", [
                          ...bundle.items,
                          { name: "", quantity: "1 pack" },
                        ])
                      }
                      className="text-[11px] font-semibold text-copper hover:text-secondary cursor-pointer"
                    >
                      + Add item
                    </button>
                  </div>
                  {bundle.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={item.name}
                        onChange={(e) =>
                          updateBundle(
                            bundle.id,
                            "items",
                            bundle.items.map((row, i) =>
                              i === idx ? { ...row, name: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Item name"
                        className="h-8 flex-1 rounded-[8px] border border-outline-variant/80 bg-surface-lowest px-2.5 text-xs text-graphite outline-none focus:border-ink"
                      />
                      <input
                        value={item.quantity}
                        onChange={(e) =>
                          updateBundle(
                            bundle.id,
                            "items",
                            bundle.items.map((row, i) =>
                              i === idx ? { ...row, quantity: e.target.value } : row
                            )
                          )
                        }
                        placeholder="Qty"
                        className="h-8 w-20 rounded-[8px] border border-outline-variant/80 bg-surface-lowest px-2 text-xs text-slate tabular-nums outline-none focus:border-ink"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateBundle(
                            bundle.id,
                            "items",
                            bundle.items.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label="Remove item"
                        className="rounded-md p-1 text-slate hover:bg-error-container hover:text-error cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant/60 pt-4">
                <Badge variant="success">Save {formatNaira(savings)}</Badge>
                <button
                  type="button"
                  onClick={() => handleSaveBundle(bundle)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-light-copper" />
                  Save bundle
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Bundle Modal */}
      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreate(false)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleCreateBundle}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Create new bundle
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Bundle title
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Senior Secondary Exam Kit"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Type
                  </label>
                  <Select
                    value={newType}
                    onChange={setNewType}
                    className="mt-1"
                    options={[
                      { value: "office", label: "Office pack" },
                      { value: "school", label: "School pack" },
                      { value: "individual", label: "Individual pack" },
                      { value: "custom", label: "Custom type…" },
                    ]}
                  />
                  {newType === "custom" && (
                    <input
                      required
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="e.g. Corporate, Exam, Home desk"
                      className="mt-2 h-9 w-full rounded-[10px] border border-copper/50 bg-ivory/60 px-3 text-xs text-graphite outline-none focus:border-ink"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Ideal for
                  </label>
                  <input
                    value={newIdealFor}
                    onChange={(e) => setNewIdealFor(e.target.value)}
                    placeholder="e.g. SS3 students"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Bundle price (₦)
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
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Regular value (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newRegularValue}
                    onChange={(e) => setNewRegularValue(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Description
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Summarize what this starter pack solves..."
                    className="mt-1 w-full rounded-[10px] border border-outline-variant p-3 text-xs outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-graphite">
                    Items inside bundle
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewItems((prev) => [...prev, { name: "", quantity: "1 pack" }])
                    }
                    className="text-xs font-semibold text-copper hover:text-secondary cursor-pointer"
                  >
                    + Add item row
                  </button>
                </div>
                {newItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={item.name}
                      onChange={(e) =>
                        setNewItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, name: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Item name (e.g. Bic Cristal Pens)"
                      className="h-9 flex-1 rounded-[8px] border border-outline-variant px-3 text-xs outline-none focus:border-ink"
                    />
                    <input
                      value={item.quantity}
                      onChange={(e) =>
                        setNewItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, quantity: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Qty"
                      className="h-9 w-24 rounded-[8px] border border-outline-variant px-2.5 text-xs outline-none focus:border-ink"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
                >
                  Create bundle
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
