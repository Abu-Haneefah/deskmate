"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/shared/ToastProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, body, link_url, is_read, created_at")
        .eq("scope", "admin")
        .order("created_at", { ascending: false });

      if (error) {
        toast({
          title: "Could not load notifications",
          description: error.message,
          variant: "error",
        });
        setItems([]);
        return;
      }

      setItems(data ?? []);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.is_read).length,
    [items]
  );

  const visibleItems = useMemo(
    () => (filter === "unread" ? items.filter((n) => !n.is_read) : items),
    [items, filter]
  );

  const markAsRead = async (id: string) => {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) {
      toast({
        title: "Could not mark as read",
        description: error.message,
        variant: "error",
      });
      return;
    }

    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const markAllRead = async () => {
    const unreadIds = items.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (error) {
      toast({
        title: "Could not update notifications",
        description: error.message,
        variant: "error",
      });
      return;
    }

    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast({
      title: "All caught up",
      description: `${unreadIds.length} notification${unreadIds.length === 1 ? "" : "s"} marked as read.`,
      variant: "copper",
    });
  };

  const deleteNotification = async (id: string) => {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", id);

    if (error) {
      toast({
        title: "Could not delete notification",
        description: error.message,
        variant: "error",
      });
      return;
    }

    setItems((prev) => prev.filter((n) => n.id !== id));
    toast({
      title: "Notification removed",
      variant: "info",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Admin{" "}
            <span className="italic font-normal text-copper">notifications</span>
          </>
        }
        description={
          unreadCount > 0
            ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"} waiting for review.`
            : "You're all caught up on alerts and operational updates."
        }
        actions={
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={() => void markAllRead()}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-deep-ink disabled:opacity-50 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4 text-light-copper" />
            Mark all as read
          </button>
        }
      />

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            filter === "all"
              ? "bg-ink text-white"
              : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
          )}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
            filter === "unread"
              ? "bg-ink text-white"
              : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
          )}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-outline-variant bg-surface-lowest p-5">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-16 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
          description={
            filter === "unread"
              ? "Every alert has been reviewed and marked as read."
              : "Low-stock alerts, order updates, and system messages will appear here."
          }
          action={
            filter === "unread" ? (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant bg-surface-lowest px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
              >
                View all notifications
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="divide-y divide-outline-variant/60 overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
          {visibleItems.map((note) => (
            <div
              key={note.id}
              className={cn(
                "flex flex-col gap-3 p-5 transition-colors sm:flex-row sm:items-start sm:justify-between",
                note.is_read ? "bg-surface-lowest" : "bg-copper-tint/35"
              )}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    note.is_read
                      ? "bg-surface-low text-slate"
                      : "bg-deep-ink text-light-copper"
                  )}
                >
                  <Bell className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">{note.title}</p>
                    {!note.is_read && <Badge variant="copper">New</Badge>}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                    {note.body}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate">
                    <span>
                      {new Date(note.created_at).toLocaleString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {note.link_url && (
                      <Link
                        href={note.link_url}
                        onClick={() => {
                          if (!note.is_read) void markAsRead(note.id);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-ink hover:text-copper"
                      >
                        Open link
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:pl-4">
                {!note.is_read && (
                  <button
                    type="button"
                    onClick={() => void markAsRead(note.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-outline-variant bg-surface-lowest px-2.5 text-[11px] font-semibold text-ink hover:bg-surface-low cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 text-copper" />
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void deleteNotification(note.id)}
                  aria-label={`Delete ${note.title}`}
                  title="Delete notification"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate transition-colors hover:bg-error-container hover:text-error cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
