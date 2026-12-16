"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Layers,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { ATTENDANCE_CHART_DATA, ENROLLMENT_CHART_DATA } from "@/data/mock-data";
import { useData } from "@/lib/data-context";
import { formatCurrency } from "@/lib/utils";
import { listCourses } from "../courses/actions";
import { listBatches } from "../batches/actions";

export default function AdminDashboardPage() {
  const {
    students,
    teachers,
    fees,
    activities,
    isRefreshing,
    simulatedError,
    triggerRefresh,
  } = useData();
  const [courseCount, setCourseCount] = useState<number | null>(null);
  const [batchCount, setBatchCount] = useState<number | null>(null);
  const [referenceDataError, setReferenceDataError] = useState<string | null>(null);
  const [isLoadingReferenceData, setIsLoadingReferenceData] = useState(true);
  const [referenceLoadAttempt, setReferenceLoadAttempt] = useState(0);

  const totalCollected = fees.reduce((acc, f) => acc + f.paidAmount, 0);
  const totalPending = fees.reduce(
    (acc, f) => acc + Math.max(0, f.totalAmount - f.paidAmount),
    0
  );
  useEffect(() => {
    let active = true;
    void Promise.all([listCourses(), listBatches()])
      .then(([courseResult, batchResult]) => {
        if (!active) return;
        if (!courseResult.ok) {
          setReferenceDataError(courseResult.error);
          return;
        }
        if (!batchResult.ok) {
          setReferenceDataError(batchResult.error);
          return;
        }
        setCourseCount(courseResult.data.length);
        setBatchCount(batchResult.data.length);
        setReferenceDataError(null);
      })
      .catch((error: unknown) => {
        if (active) {
          setReferenceDataError(
            error instanceof Error ? error.message : "Unable to load courses and batches."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingReferenceData(false);
      });

    return () => {
      active = false;
    };
  }, [referenceLoadAttempt]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Admin Overview"
          description="Monitor institute enrollment, attendance trends, revenue collection, and daily operations."
          actions={
            <>
              <Link href="/students">
                <Button variant="outline" size="sm">
                  <Users className="h-4 w-4" />
                  Manage Students
                </Button>
              </Link>
              <Link href="/notices">
                <Button variant="secondary" size="sm">
                  <Bell className="h-4 w-4" />
                  Post Notice
                </Button>
              </Link>
            </>
          }
        />

        <p
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Course and batch totals are loaded from Supabase. Student, teacher, fee, activity, and
          chart data on this dashboard still use the demo data provider.
        </p>

        {simulatedError && (
          <ErrorState message={simulatedError} onRetry={triggerRefresh} />
        )}
        {referenceDataError && (
          <ErrorState
            message={referenceDataError}
            onRetry={() => {
              setReferenceDataError(null);
              setIsLoadingReferenceData(true);
              setReferenceLoadAttempt((attempt) => attempt + 1);
            }}
          />
        )}

        {isRefreshing ? (
          <LoadingState message="Refreshing institute metrics..." />
        ) : (
          <>
            {/* 6 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                label="Total Students"
                value={students.length}
                subtitle={`${students.filter((s) => s.status === "Active").length} currently active`}
                icon={GraduationCap}
                accent="indigo"
                trend={{ value: "+12.4%", positive: true }}
              />
              <StatCard
                label="Total Teachers"
                value={teachers.length}
                subtitle={`${teachers.filter((t) => t.status === "Active").length} active faculty`}
                icon={UserCheck}
                accent="navy"
                trend={{ value: "100% staffed", positive: true }}
              />
              <StatCard
                label="Total Courses"
                value={isLoadingReferenceData ? "…" : (courseCount ?? "—")}
                subtitle="Institute courses"
                icon={BookOpen}
                accent="sky"
              />
              <StatCard
                label="Total Batches"
                value={isLoadingReferenceData ? "…" : (batchCount ?? "—")}
                subtitle="Institute batches"
                icon={Layers}
                accent="indigo"
              />
              <StatCard
                label="Fees Collected"
                value={formatCurrency(totalCollected)}
                subtitle="Current academic cycle"
                icon={Wallet}
                accent="emerald"
                trend={{ value: "+18.2%", positive: true }}
              />
              <StatCard
                label="Pending Fees"
                value={formatCurrency(totalPending)}
                subtitle={`${fees.filter((f) => f.status === "Overdue").length} overdue invoices`}
                icon={CreditCard}
                accent="amber"
                trend={{ value: "Follow-up due", positive: false }}
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Student Enrollment Chart */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Student Enrollment Growth
                    </h2>
                    <p className="text-xs text-slate-500">
                      Monthly enrolled students vs. institute target
                    </p>
                  </div>
                  <Link
                    href="/students"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View all
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ENROLLMENT_CHART_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="enrollGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="students"
                        name="Enrolled"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        fill="url(#enrollGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="target"
                        name="Target"
                        stroke="#94a3b8"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        fill="transparent"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Attendance Chart */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Weekly Attendance Rate
                    </h2>
                    <p className="text-xs text-slate-500">
                      Percentage of present vs. absent students across active batches
                    </p>
                  </div>
                  <Link
                    href="/attendance"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Mark attendance
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ATTENDANCE_CHART_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="presentRate" name="Present %" fill="#0f172a" radius={[6, 6, 0, 0]} barSize={22} />
                      <Bar dataKey="absentRate" name="Absent %" fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Bottom Grid: Recent Activities + Quick Modules */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-slate-900">Recent Activities</h2>
                  <span className="text-xs text-slate-400">Live session log</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {activities.slice(0, 6).map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {act.type === "payment" ? (
                            <CreditCard className="h-4 w-4" />
                          ) : act.type === "attendance" ? (
                            <CalendarCheck className="h-4 w-4" />
                          ) : act.type === "notice" ? (
                            <Bell className="h-4 w-4" />
                          ) : (
                            <GraduationCap className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{act.title}</p>
                          <p className="text-xs text-slate-500">{act.description}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">{act.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Quick Shortcuts</h2>
                <div className="grid grid-cols-1 gap-2.5">
                  {[
                    { label: "Enroll New Student", href: "/students", desc: "Admission & batch assignment" },
                    { label: "Mark Daily Attendance", href: "/attendance", desc: "Record batch presence" },
                    { label: "Collect Fee Payment", href: "/fees", desc: "Update pending invoices" },
                    { label: "Schedule a Batch", href: "/batches", desc: "Assign course & instructor" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{item.label}</p>
                        <p className="text-xs text-slate-500">{item.desc}</p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
