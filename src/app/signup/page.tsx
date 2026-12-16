"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(100),
    instituteName: z.string().trim().min(2, "Enter your institute name").max(120),
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [signupError, setSignupError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupFormValues) => {
    setSignupError(null);
    try {
      const { error, data } = await createClient().auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.fullName,
            institute_name: values.instituteName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (error) {
        setSignupError(error.message);
        return;
      }

      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
      } else {
        setConfirmationEmail(values.email.trim());
      }
    } catch (error) {
      setSignupError(
        error instanceof Error ? error.message : "Unable to create your account."
      );
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight text-slate-900">EduManage</p>
            <p className="text-xs font-medium uppercase tracking-widest text-indigo-600">
              Institute Management SaaS
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create an administrator account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your account will be securely linked to a new institute workspace.
          </p>

          {confirmationEmail ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              Check {confirmationEmail} for a confirmation link to finish creating your account.
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {signupError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {signupError}
                </div>
              )}

              {(
                [
                  ["fullName", "Full name", "Your name", "text"],
                  ["instituteName", "Institute name", "Your institute", "text"],
                  ["email", "Email address", "name@example.com", "email"],
                  ["password", "Password", "At least 8 characters", "password"],
                  ["confirmPassword", "Confirm password", "Re-enter your password", "password"],
                ] as const
              ).map(([name, label, placeholder, type]) => (
                <div key={name}>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    {label}
                  </label>
                  <input
                    type={type}
                    autoComplete={
                      name === "email"
                        ? "email"
                        : name === "password"
                          ? "new-password"
                          : undefined
                    }
                    placeholder={placeholder}
                    {...register(name)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                  {errors[name] && (
                    <p className="mt-1 text-xs text-rose-600">{errors[name]?.message}</p>
                  )}
                </div>
              ))}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                Create account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-slate-500">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
