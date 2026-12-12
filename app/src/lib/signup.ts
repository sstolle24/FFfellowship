import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Sign-up fields that may go into Supabase user metadata. Metadata is stored
 * on auth.users and returned to the client in the session JWT, so the
 * leaders-only `intake_reason` is kept out of it and written to
 * profile_intake by the server instead.
 */
export function splitSignUp<T extends { email: string; password: string; intake_reason?: string; phone?: string; referred_by?: string; commitment?: string }>(data: T) {
  // Phone and "referred by" stay out of metadata too (the JWT); commitment is only checked.
  const { email, password, intake_reason, phone, referred_by, commitment: _c, ...meta } = data;
  void _c;
  return {
    email, password, intakeReason: intake_reason?.trim() || null, meta,
    extras: { phone: phone?.trim() || null, referred_by: referred_by?.trim() || null },
  };
}

/** His phone and who referred him (service client), only while still empty — a repeat sign-up can't overwrite them. */
export async function saveSignUpExtras(db: SupabaseClient, profileId: string, extras: { phone: string | null; referred_by: string | null }) {
  if (extras.phone) {
    const { error } = await db.from("profiles").update({ phone: extras.phone }).eq("id", profileId).is("phone", null);
    if (error) console.error("phone save failed", error.message);
  }
  if (extras.referred_by) {
    const { error } = await db.from("profiles").update({ referred_by: extras.referred_by }).eq("id", profileId).is("referred_by", null);
    if (error) console.error("referral save failed", error.message);
  }
}

/**
 * Fills in his intake reason (service client). The sign-up trigger creates
 * the row empty; this only writes while it is still null, so a repeat
 * sign-up can never overwrite what a man already told the leaders.
 */
export async function saveIntakeReason(db: SupabaseClient, profileId: string, reason: string) {
  const { error } = await db.from("profile_intake").update({ intake_reason: reason })
    .eq("profile_id", profileId).is("intake_reason", null);
  if (error) console.error("intake save failed", error.message);
}
