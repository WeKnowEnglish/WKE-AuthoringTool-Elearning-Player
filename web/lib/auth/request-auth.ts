import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** Reuse verified auth within one render only; never cache sessions across requests. */
export const getRequestAuth = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { supabase, user, error };
});
