"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { DEMO_USERS } from "@/data/mock-data";
import { UserRole } from "@/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid institute email address"),
  password: z.string().min(4, "Password must be at least 4 characters"),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { pushToast } = useData();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>("admin");
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: DEMO_USERS.admin.email,
      password: "demo1234",
      rememberMe: true,
    },
  });

  const handleQuickFill = (role: UserRole) => {
    setSelectedRole(role);
    setValue("email", DEMO_USERS[role].email, { shouldValidate: true });
    setValue("password", "demo1234", { shouldValidate: true });
    setAuthError(null);
  };

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    const result = await login(
      values.email,
      values.password,
      selectedRole,
      Boolean(values.rememberMe)
    );
    if (!result.ok || !result.user) {
      setAuthError(result.error ?? "Authentication failed.");
      return;
    }

    pushToast({
      title: `Welcome back, ${result.user.name}`,
      description: `Signed in to ${result.user.role} workspace.`,
      variant: "success",
    });

    if (result.user.role === "teacher") router.push("/teacher-dashboard");
    else if (result.user.role === "student") router.push("/student-dashboard");
    else router.push("/dashboard");
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setForgotOpen(false);
    pushToast({
      title: "Reset link sent",
      description: `Password recovery instructions sent to ${resetEmail}.`,
      variant: "info",
    });
    setResetEmail("");
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0f172a] text-white p-12 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">EduManage</p>
            <p className="text-xs font-medium uppercase tracking-widest text-indigo-300">
              Institute Management SaaS
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3.5 py-1 text-xs font-medium text-indigo-300 ring-1 ring-indigo-400/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            Built for Modern Coaching & Training Institutes
          </span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Run admissions, batches, attendance & fees from one unified workspace.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Give administrators, faculty, and students dedicated portals with real-time
            visibility into schedules, tuition invoices, and academic progress.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              "Role-based Admin, Teacher & Student Portals",
              "Interactive Batch & Attendance Tracking",
              "Invoice & Payment History Management",
              "Instant Announcements & Notice Board",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-slate-800 pt-6 text-xs text-slate-400">
          <span>© 2026 EduManage Systems</span>
          <span>v1.0 • Frontend Prototype</span>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f172a] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">EduManage</p>
              <p className="text-[11px] font-medium text-indigo-600">Institute Management SaaS</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-7 sm:p-8 shadow-sm">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="text-sm text-slate-500">
                Choose a demo role or enter your institute credentials.
              </p>
            </div>

            {/* Quick Role Selector */}
            <div className="mt-5">
              <p className="text-xs font-medium text-slate-500 mb-2">Quick Demo Login As</p>
              <div className="grid grid-cols-3 gap-2">
                {(["admin", "teacher", "student"] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleQuickFill(role)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-all cursor-pointer ${
                      selectedRole === role
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {authError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="admin@edumanage.in"
                    {...register("email")}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    {...register("password")}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register("rememberMe")}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                Sign in to Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        subtitle="Enter your registered institute email to receive a reset link."
        size="sm"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Registered Email
            </label>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@edumanage.in"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              Send Reset Link
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
