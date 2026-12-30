"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { BRAND } from "@/config/brand";

export interface AdminProfile {
  userId: string | null;
  fullName: string;
  roleTitle: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
}

const DEFAULT_PROFILE: AdminProfile = {
  userId: null,
  fullName: "Deskmate Admin",
  roleTitle: "Owner · Super Admin",
  email: BRAND.adminEmail,
  phone: BRAND.whatsappDisplay,
  avatarUrl: null,
};

interface AdminProfileContextValue {
  profile: AdminProfile;
  loading: boolean;
  updateProfile: (patch: Partial<AdminProfile>) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const STORAGE_KEY = "deskmate-admin-profile-v1";
const AdminProfileContext = createContext<AdminProfileContextValue | null>(null);

export function AdminProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<AdminProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    // Seed from localStorage for instant paint (including avatar/phone)
    let localPatch: Partial<AdminProfile> = {};
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        localPatch = JSON.parse(raw) as Partial<AdminProfile>;
        setProfile((prev) => ({ ...prev, ...localPatch }));
      }
    } catch {
      // Ignore storage errors
    }

    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: adminRow } = await supabase
        .from("admins")
        .select("user_id, full_name, email, role")
        .eq("user_id", user.id)
        .maybeSingle();

      const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
      const resolved: AdminProfile = {
        userId: user.id,
        fullName:
          adminRow?.full_name ||
          meta.full_name ||
          localPatch.fullName ||
          DEFAULT_PROFILE.fullName,
        roleTitle:
          meta.role_title ||
          localPatch.roleTitle ||
          DEFAULT_PROFILE.roleTitle,
        email: adminRow?.email || user.email || DEFAULT_PROFILE.email,
        phone: meta.phone || localPatch.phone || DEFAULT_PROFILE.phone,
        avatarUrl: meta.avatar_url ?? localPatch.avatarUrl ?? null,
      };

      setProfile(resolved);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
      } catch {
        // Ignore storage errors
      }
    } catch {
      // Keep local fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadProfile]);

  const updateProfile = useCallback(
    async (patch: Partial<AdminProfile>): Promise<{ error?: string }> => {
      const next = { ...profile, ...patch };
      setProfile(next);

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }

      if (!isSupabaseConfigured()) {
        return {};
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return { error: "Session expired. Please sign in again." };

        // 1. Update public.admins full_name & email
        const { error: dbError } = await supabase
          .from("admins")
          .update({
            full_name: next.fullName,
            email: next.email,
          })
          .eq("user_id", user.id);

        if (dbError) {
          return { error: dbError.message };
        }

        // 2. Store avatar, phone & role_title inside Supabase Auth user_metadata
        const { error: metaError } = await supabase.auth.updateUser({
          data: {
            full_name: next.fullName,
            role_title: next.roleTitle,
            phone: next.phone,
            avatar_url: next.avatarUrl,
          },
        });

        if (metaError) {
          return { error: metaError.message };
        }

        return {};
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : "Failed to save profile.",
        };
      }
    },
    [profile]
  );

  return (
    <AdminProfileContext.Provider
      value={{ profile, loading, updateProfile, refreshProfile: loadProfile }}
    >
      {children}
    </AdminProfileContext.Provider>
  );
}

export function useAdminProfile() {
  const ctx = useContext(AdminProfileContext);
  if (!ctx) {
    return {
      profile: DEFAULT_PROFILE,
      loading: false,
      updateProfile: async (): Promise<{ error?: string }> => ({}),
      refreshProfile: async () => {},
    };
  }
  return ctx;
}
