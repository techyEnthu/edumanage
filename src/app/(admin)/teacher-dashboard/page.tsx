"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarCheck,
  Check,
  Clock,
  Layers,
  Search,
  Users,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { AttendanceStatus } from "@/types";

export default function TeacherDashboardPage() {
  const { user } = useAuth();
  const { teachers, batches, courses, students, attendance, saveBatchAttendance } = useData();

  const teacher = teachers.find((t) => t.id === user?.entityId) ?? teachers[0];
  const assignedBatches = useMemo(
    () => batches.filter((b) => b.teacherId === teacher?.id),
    [batches, teacher]
  );

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    assignedBatches[0]?.id ?? batches[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState<string>("2026-12-15");
  const [search, setSearch] = useState("");
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});

  const assignedStudents = useMemo(() => {
    const batchIds = new Set(assignedBatches.map((b) => b.id));
    return students.filter((s) => batchIds.has(s.batchId));
  }, [assignedBatches, students]);

  const activeBatchStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          s.batchId === selectedBatchId &&
          (s.fullName.toLowerCase().includes(search.toLowerCase()) ||
            s.admissionNumber.toLowerCase().includes(search.toLowerCase()))
      ),
    [students, selectedBatchId, search]
  );

  const getStudentStatus = (studentId: string): AttendanceStatus => {
    if (draftStatuses[studentId]) return draftStatuses[studentId];
    const existing = attendance.find(
      (a) => a.batchId === selectedBatchId && a.date === selectedDate && a.studentId === studentId
    );
    return existing?.status ?? "Present";
  };

  const handleToggle = (studentId: string, status: AttendanceStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = () => {
    const entries = activeBatchStudents.map((s) => ({
      studentId: s.id,
      status: getStudentStatus(s.id),
    }));
    saveBatchAttendance(selectedBatchId, selectedDate, entries);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title={`Faculty Workspace — ${teacher?.fullName ?? "Instructor"}`}
          description={`${teacher?.subject ?? "Department"} • ${teacher?.qualification ?? ""}`}
        />

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Assigned Batches"
            value={assignedBatches.length}
            subtitle="Active cohorts"
            icon={Layers}
            accent="indigo"
          />
          <StatCard
            label="Assigned Students"
            value={assignedStudents.length}
            subtitle="Across your cohorts"
            icon={Users}
            accent="navy"
          />
          <StatCard
            label="Avg. Attendance"
            value="91%"
            subtitle="This week across batches"
            icon={CalendarCheck}
            accent="emerald"
          />
        </div>

        {/* Assigned Batches */}
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Your Assigned Batches</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {assignedBatches.map((batch) => {
              const course = courses.find((c) => c.id === batch.courseId);
              const isSelected = batch.id === selectedBatchId;
              return (
                <button
                  key={batch.id}
                  type="button"
                  onClick={() => {
                    setSelectedBatchId(batch.id);
                    setDraftStatuses({});
                  }}
                  className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600/20"
                      : "border-slate-200/80 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-indigo-600">{course?.code}</p>
                      <h3 className="text-base font-bold text-slate-900">{batch.name}</h3>
                      <p className="text-xs text-slate-500">{course?.title}</p>
                    </div>
                    <Badge variant={getStatusBadgeVariant(batch.status)}>{batch.status}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {batch.timing} ({batch.days})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {batch.studentCount} / {batch.capacity} students
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Attendance & Student List */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 p-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Batch Attendance & Student Roster
              </h2>
              <p className="text-xs text-slate-500">
                Mark present or absent for the selected batch and date.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student..."
                  className="h-9 rounded-lg border border-slate-200 pl-8 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setDraftStatuses({});
                }}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <Button variant="secondary" size="sm" onClick={handleSave}>
                Save Attendance
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Admission No</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Overall %</th>
                  <th className="px-5 py-3 text-right">Mark Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeBatchStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                      No students found in this batch.
                    </td>
                  </tr>
                ) : (
                  activeBatchStudents.map((student) => {
                    const currentStatus = getStudentStatus(student.id);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                          {student.admissionNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-900">{student.fullName}</p>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                          {student.attendancePercentage}%
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggle(student.id, "Present")}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                currentStatus === "Present"
                                  ? "bg-emerald-600 text-white"
                                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggle(student.id, "Absent")}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                currentStatus === "Absent"
                                  ? "bg-rose-600 text-white"
                                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              <X className="h-3.5 w-3.5" />
                              Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
