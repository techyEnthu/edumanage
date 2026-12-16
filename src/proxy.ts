import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabaseConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirectToLogin(request, response);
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
    return redirectToLogin(request, response);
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
  if (!membership) return redirectToLogin(request, response);

  return response;
}

function redirectToLogin(request: NextRequest, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/students/:path*",
    "/teachers/:path*",
    "/courses/:path*",
    "/batches/:path*",
    "/attendance/:path*",
    "/fees/:path*",
    "/notices/:path*",
    "/teacher-dashboard/:path*",
    "/student-dashboard/:path*",
  ],
};
