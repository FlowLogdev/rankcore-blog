import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service client that bypasses RLS. Server-only: webhooks, enrollment writes. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
