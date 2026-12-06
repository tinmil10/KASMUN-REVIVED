import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serviceRoleKey, supabaseUrl } from "@/lib/env.server";

/* The one privileged client. RLS is on with no policies for anon, so every
   read and write in this app goes through here, inside a route handler or a
   server action — never from a component that could be sent to the browser. */
let cached: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!cached) {
    cached = createClient(supabaseUrl(), serviceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { "x-application-name": "kasmun-hq" } },
    });
  }
  return cached;
}
