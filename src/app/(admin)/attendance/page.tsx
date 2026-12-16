"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Check, CheckCheck, Users, X } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { formatDate } from "@/lib/utils";
import { listCourses } from "../courses/actions";
import type { CourseRecord } from "../courses/actions";
import { listBatches } from "../batches/actions";
import type { BatchRecord } from "../batches/actions";
import {
  listAttendanceForBatch,
  saveBatchAttendance,
} from "./actions";
import type { AttendanceStatus, AttendanceStudentRecord } from "./actions";

function statusLabel(status: AttendanceStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function AttendancePage() {
  const { pushToast } = useData();
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [batchLoading, setBatchLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchStudents, setBatchStudents] = useState<AttendanceStudentRecord[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [batchLoadAttempt, setBatchLoadAttempt] = useState(0);
  const [attendanceLoadAttempt, setAttendanceLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([listBatches(), listCourses()])
      .then(([batchResult, courseResult]) => {
        if (!active) return;
        if (!batchResult.ok) {
          setLoadError(batchResult.error);
          return;
        }
        if (!courseResult.ok) {
          setLoadError(courseResult.error);
          return;
        }
        setBatches(batchResult.data);
        setCourses(courseResult.data);
        const nextBatchId = batchResult.data[0]?.id ?? "";
        setSelectedBatchId(nextBatchId);
        setAttendanceLoading(Boolean(nextBatchId));
        setAttendanceLoadAttempt((attempt) => attempt + 1);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load attendance data.");
        }
      })
      .finally(() => {
        if (active) setBatchLoading(false);
      });

    return () => {
      active = false;
    };
  }, [batchLoadAttempt]);

  useEffect(() => {
    if (!selectedBatchId) return;
    let active = true;
    void listAttendanceForBatch(selectedBatchId, selectedDate)
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setLoadError(result.error);
        } else {
          setLoadError(null);
          setBatchStudents(result.data);
          setDraftStatuses({});
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load attendance.");
        }
      })
      .finally(() => {
        if (active) setAttendanceLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBatchId, selectedDate, attendanceLoadAttempt]);

  const selectedBatch = batches.find((batch) => batch.id === selectedBatchId);
  const selectedCourse = courses.find((course) => course.id === selectedBatch?.courseId);

  const getStatus = (studentId: string): AttendanceStatus =>
    draftStatuses[studentId] ??
    batchStudents.find((student) => student.id === studentId)?.status ??
    "present";

  const batchStudentsWithStatus = useMemo(
    () =>
      batchStudents.map((student) => ({
        ...student,
        selectedStatus: draftStatuses[student.id] ?? student.status ?? "present",
      })),
    [batchStudents, draftStatuses]
  );

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setDraftStatuses((current) => ({ ...current, [studentId]: status }));
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((student) => {
      next[student.id] = "present";
    });
    setDraftStatuses(next);
  };

  const handleSave = async () => {
    if (!selectedBatchId || batchStudents.length === 0) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const result = await saveBatchAttendance({
        batchId: selectedBatchId,
        attendanceDate: selectedDate,
        entries: batchStudentsWithStatus.map((student) => ({
          studentId: student.id,
          status: student.selectedStatus,
        })),
      });
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }
      setBatchStudents(
        batchStudentsWithStatus.map(({ selectedStatus, ...student }) => ({
          ...student,
          status: selectedStatus,
        }))
      );
      setDraftStatuses({});
      pushToast({
        title: "Attendance saved",
        description: `Saved ${result.data} attendance records for ${formatDate(selectedDate)}.`,
        variant: "success",
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Unable to save attendance.");
    } finally {
      setIsSaving(false);
    }
  };

  const presentCount = batchStudentsWithStatus.filter(
    (student) => student.selectedStatus === "present" || student.selectedStatus === "late"
  ).length;
  const sessionPercentage =
    batchStudentsWithStatus.length > 0
      ? Math.round((presentCount / batchStudentsWithStatus.length) * 100)
      : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Attendance Management"
          description="Select an institute batch and date to record enrolled students' attendance."
          actions={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={markAllPresent}
                disabled={batchStudents.length === 0 || attendanceLoading}
              >
                <CheckCheck className="h-4 w-4" />
                Mark All Present
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSave}
                disabled={!selectedBatchId || batchStudents.length === 0 || attendanceLoading}
                isLoading={isSaving}
              >
                Save Attendance
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Select Batch</label>
            <select
              value={selectedBatchId}
              onChange={(event) => {
                setSelectedBatchId(event.target.value);
                setAttendanceLoading(Boolean(event.target.value));
                setLoadError(null);
                setBatchStudents([]);
                setDraftStatuses({});
              }}
              disabled={batchLoading || batches.length === 0}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Session Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => {
                setSelectedDate(event.target.value);
                setAttendanceLoading(true);
                setLoadError(null);
                setDraftStatuses({});
              }}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col justify-center rounded-xl border border-slate-100 bg-slate-50 px-4 py-2">
            <span className="text-[11px] font-medium text-slate-500">Course</span>
            <span className="truncate text-xs font-semibold text-slate-900">
              {selectedCourse?.name ?? (selectedBatch?.courseId ? "Unavailable" : "Unassigned")}
            </span>
          </div>
        </div>

        {loadError ? (
          <ErrorState
            message={loadError}
            onRetry={() => {
              setBatchLoading(true);
              setAttendanceLoading(Boolean(selectedBatchId));
              setLoadError(null);
              setBatchLoadAttempt((attempt) => attempt + 1);
            }}
          />
        ) : batchLoading ? (
          <LoadingState message="Loading institute batches..." />
        ) : batches.length === 0 ? (
          <EmptyState
            title="No batches yet"
            description="Create an institute batch before recording attendance."
          />
        ) : attendanceLoading ? (
          <LoadingState message="Loading enrolled students and attendance..." />
        ) : batchStudents.length === 0 ? (
          <EmptyState
            title="No students enrolled in this batch"
            description="Enroll existing institute students in Batch Management before recording attendance."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Selected Present Rate"
                value={`${sessionPercentage}%`}
                subtitle={`${presentCount} of ${batchStudents.length} selected present or late`}
                icon={CalendarCheck}
                accent="emerald"
              />
              <StatCard
                label="Enrolled Students"
                value={batchStudents.length}
                subtitle="Selected batch roster"
                icon={Users}
                accent="indigo"
              />
              <StatCard
                label="Batch Dates"
                value={selectedBatch?.startDate ? formatDate(selectedBatch.startDate) : "—"}
                subtitle={
                  selectedBatch?.endDate ? `Ends ${formatDate(selectedBatch.endDate)}` : "End date not set"
                }
                icon={CalendarCheck}
                accent="navy"
              />
            </div>

            {saveError && (
              <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {saveError}
              </p>
            )}
            {batchStudents.some((student) => student.status === null) && (
              <p
                role="note"
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
              >
                Students without a saved record are preselected as Present. Save Attendance to
                record the selected statuses.
              </p>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Admission No</th>
                      <th className="px-5 py-3.5">Student Name</th>
                      <th className="px-5 py-3.5">Saved Status</th>
                      <th className="px-5 py-3.5 text-right">Mark Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batchStudentsWithStatus.map((student) => {
                      const status = getStatus(student.id);
                      return (
                        <tr key={student.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                            {student.admissionNumber ?? "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {student.fullName ?? "Unnamed student"}
                            </p>
                            <p className="text-xs text-slate-500">{student.phone ?? ""}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            {student.status === null ? (
                              <span className="text-xs text-slate-500">Not recorded</span>
                            ) : (
                              <Badge variant={getStatusBadgeVariant(statusLabel(student.status))}>
                                {statusLabel(student.status)}
                              </Badge>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              {(["present", "late", "absent"] as AttendanceStatus[]).map((option) => (
                                <button
                                  key={option}
                                  type="button"
                                  onClick={() => setStatus(student.id, option)}
                                  aria-pressed={status === option}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                                    status === option
                                      ? option === "present"
                                        ? "bg-emerald-600 text-white"
                                        : option === "late"
                                          ? "bg-amber-500 text-white"
                                          : "bg-rose-600 text-white"
                                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  {option === "present" && <Check className="h-3.5 w-3.5" />}
                                  {option === "absent" && <X className="h-3.5 w-3.5" />}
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
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
