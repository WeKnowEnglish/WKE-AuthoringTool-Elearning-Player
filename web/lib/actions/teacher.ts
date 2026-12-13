"use server";

import { isTeacher } from "@/lib/auth/roles";
import { getRequestAuth } from "@/lib/auth/request-auth";

export async function requireTeacher() {
  const { supabase, user } = await getRequestAuth();
  if (!user || !isTeacher(user)) {
    throw new Error("Teacher authentication required.");
  }
  return { supabase, user };
}
