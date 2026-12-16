"use client";

import React from "react";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  Clock,
  CreditCard,
  GraduationCap,
  MapPin,
  UserCheck,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { students, courses, batches, teachers, attendance, fees, notices } = useData();

  // Resolve current student (defaults to std-1 for demo preview)
  const student =
    students.find((s) => s.id === user?.entityId) ?? students[0];
  const course = courses.find((c) => c.id === student?.courseId);
  const batch = batches.find((b) => b.id === student?.batchId);
  const teacher = teachers.find((t) => t.id === batch?.teacherId);
  const studentFee = fees.find((f) => f.studentId === student?.id);

  const studentAttendance = attendance.filter((a) => a.studentId === student?.id);
  const presentCount = studentAttendance.filter(
    (a) => a.status === "Present" || a.status === "Late"
  ).length;
  const studentNotices = notices.filter(
    (n) => n.publishStatus === "Published" && (n.audience === "All" || n.audience === "Students")
  );

  if (!student) {
    return (
      <DashboardLayout>
        <EmptyState
          title="Student profile not found"
          description="No student record is linked to this demo session."
        />
      </DashboardLayout>
    );
  }

  const pendingAmount = studentFee
    ? Math.max(0, studentFee.totalAmount - studentFee.paidAmount)
    : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${student.fullName}`}
          description={`Admission No: ${student.admissionNumber} • ${course?.title ?? "Program"}`}
          actions={
            <Badge variant={getStatusBadgeVariant(student.status)} className="px-3 py-1">
              Status: {student.status}
            </Badge>
          }
        />

        {/* Student KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Attendance Rate"
            value={`${student.attendancePercentage}%`}
            subtitle={`${presentCount} of ${studentAttendance.length} recent sessions`}
            icon={CalendarCheck}
            accent="emerald"
          />
          <StatCard
            label="Course Progress"
            value={course?.code ?? "—"}
            subtitle={`${course?.durationMonths ?? 0} Months Program`}
            icon={BookOpen}
            accent="indigo"
          />
          <StatCard
            label="Fees Paid"
            value={formatCurrency(studentFee?.paidAmount ?? 0)}
            subtitle={`Of ${formatCurrency(studentFee?.totalAmount ?? 0)} total`}
            icon={CreditCard}
            accent="sky"
          />
          <StatCard
            label="Pending Balance"
            value={formatCurrency(pendingAmount)}
            subtitle={studentFee ? `Due ${formatDate(studentFee.dueDate)}` : "No dues"}
            icon={GraduationCap}
            accent={pendingAmount > 0 ? "amber" : "emerald"}
          />
        </div>

        {/* Course & Batch + Fee Status */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Course & Batch Info */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Course & Batch Information
              </h2>
              {batch && <Badge variant={getStatusBadgeVariant(batch.status)}>{batch.status}</Badge>}
            </div>

            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                {course?.code}
              </p>
              <h3 className="text-lg font-bold text-slate-900">{course?.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{course?.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-3">
                <Clock className="h-4 w-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-500">Batch & Timing</p>
                  <p className="text-xs font-semibold text-slate-900">{batch?.name ?? "—"}</p>
                  <p className="text-xs text-slate-600">{batch?.timing ?? "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-3">
                <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-500">Schedule & Room</p>
                  <p className="text-xs font-semibold text-slate-900">{batch?.days ?? "—"}</p>
                  <p className="text-xs text-slate-600">{batch?.room ?? "—"}</p>
                </div>
              </div>
              <div className="sm:col-span-2 flex items-center gap-2.5 rounded-xl border border-slate-100 p-3">
                <UserCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-500">Lead Instructor</p>
                  <p className="text-xs font-semibold text-slate-900">
                    {teacher?.fullName ?? "Assigned Faculty"} ({teacher?.qualification ?? ""})
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Fee Status & Payment History */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Fee Status & History</h2>
              {studentFee && (
                <Badge variant={getStatusBadgeVariant(studentFee.status)}>
                  {studentFee.status}
                </Badge>
              )}
            </div>

            {studentFee ? (
              <>
                <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100 text-center">
                  <div>
                    <p className="text-[11px] text-slate-500">Total Fee</p>
                    <p className="text-sm font-bold text-slate-900">
                      {formatCurrency(studentFee.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Paid</p>
                    <p className="text-sm font-bold text-emerald-600">
                      {formatCurrency(studentFee.paidAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Due</p>
                    <p className="text-sm font-bold text-amber-600">
                      {formatCurrency(pendingAmount)}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">Recent Payments</p>
                  {studentFee.payments.length === 0 ? (
                    <p className="text-xs text-slate-500">No payments recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {studentFee.payments.map((pay) => (
                        <div
                          key={pay.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {formatCurrency(pay.amount)}
                            </p>
                            <p className="text-slate-500">
                              {pay.method} • Ref: {pay.referenceNo}
                            </p>
                          </div>
                          <span className="text-slate-400">{formatDate(pay.paidOn)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">No fee invoice generated yet.</p>
            )}
          </div>
        </div>

        {/* Attendance Log & Notices */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Attendance Log</h2>
            {studentAttendance.length === 0 ? (
              <p className="text-xs text-slate-500">No attendance entries recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {studentAttendance.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="text-xs font-medium text-slate-700">
                      {formatDate(entry.date)}
                    </span>
                    <Badge variant={getStatusBadgeVariant(entry.status)}>{entry.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Institute Notices</h2>
            </div>
            {studentNotices.length === 0 ? (
              <p className="text-xs text-slate-500">No announcements at the moment.</p>
            ) : (
              <div className="space-y-3">
                {studentNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{notice.title}</p>
                      <Badge variant={getStatusBadgeVariant(notice.priority)}>
                        {notice.priority}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{notice.content}</p>
                    <p className="text-[11px] text-slate-400 pt-1">
                      Posted {formatDate(notice.createdAt)} • {notice.createdBy}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
