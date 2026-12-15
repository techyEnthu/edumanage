"use client";

import React, { useMemo, useState } from "react";
import { CalendarCheck, Check, CheckCheck, Clock, Users, X } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { AttendanceStatus } from "@/types";

export default function AttendancePage() {
  const { batches, courses, students, attendance, saveBatchAttendance } = useData();
  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id ?? "");
  const [selectedDate, setSelectedDate] = useState<string>("2026-12-15");
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});

  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === selectedBatchId),
    [students, selectedBatchId]
  );

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);
  const selectedCourse = courses.find((c) => c.id === selectedBatch?.courseId);

  const getStatus = (studentId: string): AttendanceStatus => {
    if (draftStatuses[studentId]) return draftStatuses[studentId];
    const saved = attendance.find(
      (a) => a.batchId === selectedBatchId && a.date === selectedDate && a.studentId === studentId
    );
    return saved?.status ?? "Present";
  };

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((s) => {
      next[s.id] = "Present";
    });
    setDraftStatuses(next);
  };

  const handleSave = () => {
    const entries = batchStudents.map((s) => ({
      studentId: s.id,
      status: getStatus(s.id),
    }));
    saveBatchAttendance(selectedBatchId, selectedDate, entries);
  };

  const presentCount = batchStudents.filter((s) => {
    const st = getStatus(s.id);
    return st === "Present" || st === "Late";
  }).length;

  const sessionPercentage =
    batchStudents.length > 0
      ? Math.round((presentCount / batchStudents.length) * 100)
      : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Attendance Management"
          description="Select a batch and date to mark daily student attendance and review attendance rates."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={markAllPresent}>
                <CheckCheck className="h-4 w-4" />
                Mark All Present
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSave}
                disabled={batchStudents.length === 0}
              >
                Save Attendance
              </Button>
            </>
          }
        />

        {/* Batch & Date Controls */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Select Batch
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => {
                setSelectedBatchId(e.target.value);
                setDraftStatuses({});
              }}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.timing})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Session Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setDraftStatuses({});
              }}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col justify-center rounded-xl bg-slate-50 px-4 py-2 border border-slate-100">
            <span className="text-[11px] font-medium text-slate-500">Course</span>
            <span className="text-xs font-semibold text-slate-900 truncate">
              {selectedCourse?.title ?? "—"}
            </span>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Session Attendance"
            value={`${sessionPercentage}%`}
            subtitle={`${presentCount} of ${batchStudents.length} marked present`}
            icon={CalendarCheck}
            accent="emerald"
          />
          <StatCard
            label="Batch Strength"
            value={batchStudents.length}
            subtitle={`Capacity: ${selectedBatch?.capacity ?? 0}`}
            icon={Users}
            accent="indigo"
          />
          <StatCard
            label="Schedule"
            value={selectedBatch?.days ?? "—"}
            subtitle={selectedBatch?.timing ?? ""}
            icon={Clock}
            accent="navy"
          />
        </div>

        {/* Attendance Table */}
        {batchStudents.length === 0 ? (
          <EmptyState
            title="No students in this batch"
            description="Assign students to this batch from Student Management to mark attendance."
          />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Admission No</th>
                    <th className="px-5 py-3.5">Student Name</th>
                    <th className="px-5 py-3.5">Overall %</th>
                    <th className="px-5 py-3.5">Session Status</th>
                    <th className="px-5 py-3.5 text-right">Mark Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batchStudents.map((student) => {
                    const status = getStatus(student.id);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                          {student.admissionNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{student.fullName}</p>
                          <p className="text-xs text-slate-500">{student.phone}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{ width: `${student.attendancePercentage}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-slate-700">
                              {student.attendancePercentage}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={getStatusBadgeVariant(status)}>{status}</Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            {(["Present", "Late", "Absent"] as AttendanceStatus[]).map((option) => (
                              <button
                                key={option}
                                type="button"
                                onClick={() => setStatus(student.id, option)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                  status === option
                                    ? option === "Present"
                                      ? "bg-emerald-600 text-white"
                                      : option === "Late"
                                      ? "bg-amber-500 text-white"
                                      : "bg-rose-600 text-white"
                                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {option === "Present" && <Check className="h-3.5 w-3.5" />}
                                {option === "Absent" && <X className="h-3.5 w-3.5" />}
                                {option}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
