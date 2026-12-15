"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role === "teacher") {
      router.replace("/teacher-dashboard");
    } else if (user.role === "student") {
      router.replace("/student-dashboard");
    } else {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0f172a] text-white shadow-md animate-pulse">
        <GraduationCap className="h-6 w-6" />
      </div>
      <p className="text-sm font-medium text-slate-600">Loading EduManage...</p>
    </div>
  );
}
