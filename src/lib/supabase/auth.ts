import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./server";

export interface AdminContext {
  userId: string;
  instituteId: string;
}

export async function getAdminContext(): Promise<AdminContext> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error(`Unable to verify your session: ${userError.message}`);
  }
  if (!user) {
    throw new Error("Authentication is required.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, institute_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Unable to verify admin profile: ${profileError.message}`);
  }
  if (profile?.role !== "admin" || !profile.institute_id) {
    throw new Error("Administrator access is required.");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("institute_members")
    .select("institute_id")
    .eq("user_id", user.id)
    .eq("institute_id", profile.institute_id)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`Unable to verify institute membership: ${membershipError.message}`);
  }
  if (!membership) {
    throw new Error("A verified institute membership is required.");
  }

  return { userId: user.id, instituteId: profile.institute_id };
}

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, institute_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Unable to verify admin profile: ${profileError.message}`);
  }
  if (profile?.role !== "admin" || !profile.institute_id) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("institute_members")
    .select("institute_id")
    .eq("user_id", user.id)
    .eq("institute_id", profile.institute_id)
    .maybeSingle();

  if (membershipError) {
    throw new Error(`Unable to verify institute membership: ${membershipError.message}`);
  }
  if (!membership) redirect("/login");
}
