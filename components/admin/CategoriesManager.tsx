"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_published: boolean;
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface CategoriesManagerProps {
  onCategoriesChange?: (names: string[]) => void;
}

export function CategoriesManager({
  onCategoriesChange,
}: CategoriesManagerProps) {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const notifyParent = useCallback(
    (rows: CategoryRecord[]) => {
      onCategoriesChange?.(rows.map((r) => r.name));
    },
    [onCategoriesChange]
  );

  const loadCategories = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug, description, is_published")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (error) {
        toast({
          title: "Could not load categories",
          description: error.message,
          variant: "error",
        });
        return;
      }

      const rows = data ?? [];
      setCategories(rows);
      notifyParent(rows);
    } finally {
      setLoading(false);
    }
  }, [toast, notifyParent]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadCategories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    const slug = slugify(cleaned);

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name: cleaned,
          slug,
          description: description.trim() || null,
          is_published: true,
        })
        .select("id, name, slug, description, is_published")
        .single();

      if (error || !data) {
        toast({
          title: "Could not create category",
          description: error?.message || "Unexpected error.",
          variant: "error",
        });
        return;
      }

      const next = [...categories, data];
      setCategories(next);
      notifyParent(next);
      setName("");
      setDescription("");
      toast({
        title: "Category created",
        description: `${cleaned} is now available across products and storefront.`,
        variant: "copper",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryRecord) => {
    const ok = await confirm({
      title: `Delete category "${cat.name}"?`,
      description:
        "Products linked to this category will keep existing with their category unassigned.",
      confirmLabel: "Delete category",
      variant: "danger",
    });
    if (!ok) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", cat.id);

    if (error) {
      toast({
        title: "Could not delete category",
        description: error.message,
        variant: "error",
      });
      return;
    }

    const next = categories.filter((c) => c.id !== cat.id);
    setCategories(next);
    notifyParent(next);
    toast({
      title: "Category deleted",
      description: `${cat.name} removed.`,
      variant: "info",
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-outline-variant bg-surface-lowest p-6 space-y-4 xl:col-span-4 h-fit"
      >
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Create <span className="italic font-normal text-copper">category</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate">
            Add new stationery departments directly to Supabase.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-graphite">
            Category name
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Art & Craft, Lab Supplies"
            className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
          />
          {name.trim() && (
            <p className="mt-1 text-[11px] text-slate">
              Slug: <span className="font-mono text-ink">{slugify(name)}</span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-graphite">
            Description (optional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary for storefront visitors"
            className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-ink text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
        >
          <Plus className="h-4 w-4 text-light-copper" />
          {saving ? "Creating…" : "Add category"}
        </button>
      </form>

      {/* Existing Categories */}
      <div className="rounded-2xl border border-outline-variant bg-surface-lowest overflow-hidden xl:col-span-8">
        <div className="border-b border-outline-variant px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            All categories ({categories.length})
          </h2>
        </div>

        {loading ? (
          <div className="space-y-2.5 p-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-12 animate-pulse rounded-xl bg-surface-low" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-slate">
            No categories in Supabase yet. Create your first category on the left.
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/60">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-4 px-6 py-4 text-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-low text-copper">
                    <Tag className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-ink">{cat.name}</p>
                      <Badge variant={cat.is_published ? "success" : "neutral"}>
                        {cat.is_published ? "Published" : "Hidden"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate">
                      /{cat.slug}
                      {cat.description ? ` · ${cat.description}` : ""}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate hover:bg-error-container hover:text-error cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
