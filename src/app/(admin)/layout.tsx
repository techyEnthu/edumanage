import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/supabase/auth";

async function AdminContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  await requireAdmin();
  return children;
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Verifying administrator access...
        </div>
      }
    >
      <AdminContent>{children}</AdminContent>
    </Suspense>
  );
}
