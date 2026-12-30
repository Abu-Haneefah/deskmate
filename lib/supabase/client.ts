import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "./env";

/**
 * Browser Supabase client using only public anon credentials.
 * Never imports or exposes SUPABASE_SERVICE_ROLE_KEY.
 */
export function createSupabaseBrowserClient() {
  const env = getSupabasePublicEnv();
  if (!env) {
    throw new Error(
      "Supabase environment variables are missing. Copy .env.example to .env.local."
    );
  }

  return createBrowserClient(env.url, env.anonKey);
}
