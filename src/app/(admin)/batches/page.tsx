"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar, Edit2, Plus, Search, UserCheck, Users } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { listStudents } from "@/app/(admin)/students/actions";
import type { StudentRecord } from "@/app/(admin)/students/actions";
import { listTeachers } from "@/app/(admin)/teachers/actions";
import type { TeacherRecord } from "@/app/(admin)/teachers/actions";
import { useData } from "@/lib/data-context";
import { formatDate } from "@/lib/utils";
import {
  createBatch,
  enrollStudent,
  listBatchStudents,
  listBatches,
  removeStudentEnrollment,
  updateBatch,
} from "./actions";
import type { BatchRecord, BatchStudentRecord } from "./actions";
import { listCourses } from "../courses/actions";
import type { CourseRecord } from "../courses/actions";

const optionalDateSchema = z
  .string()
  .refine(
    (value) =>
      value === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value),
    "Enter a valid date"
  );
const optionalUuidSchema = z.union([z.literal(""), z.string().uuid()]);
const batchSchema = z
  .object({
    name: z.string().trim().min(2, "Batch name must be at least 2 characters").max(200),
    courseId: optionalUuidSchema,
    teacherId: optionalUuidSchema,
    startDate: optionalDateSchema,
    endDate: optionalDateSchema,
  })
  .superRefine((value, context) => {
    if (value.startDate && value.endDate && value.endDate < value.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }
  });

type BatchFormValues = z.infer<typeof batchSchema>;

export default function BatchesPage() {
  const { pushToast } = useData();
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BatchRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [enrollmentBatch, setEnrollmentBatch] = useState<BatchRecord | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<BatchStudentRecord[]>([]);
  const [enrollmentLoading, setEnrollmentLoading] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const [enrollmentStudentId, setEnrollmentStudentId] = useState("");
  const [isSavingEnrollment, setIsSavingEnrollment] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BatchFormValues>({
    resolver: zodResolver(batchSchema),
  });

  useEffect(() => {
    let active = true;
    void Promise.all([listBatches(), listCourses(), listTeachers(), listStudents()])
      .then(([batchResult, courseResult, teacherResult, studentResult]) => {
        if (!active) return;
        const failed = [batchResult, courseResult, teacherResult, studentResult].find(
          (result) => !result.ok
        );
        if (failed && !failed.ok) {
          setLoadError(failed.error);
          return;
        }
        if (batchResult.ok) setBatches(batchResult.data);
        if (courseResult.ok) setCourses(courseResult.data);
        if (teacherResult.ok) setTeachers(teacherResult.data);
        if (studentResult.ok) setStudents(studentResult.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load batch data.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return batches.filter((batch) => {
      const course = courses.find((item) => item.id === batch.courseId);
      const teacher = teachers.find((item) => item.id === batch.teacherId);
      const matchesSearch = `${batch.name} ${course?.name ?? ""} ${teacher?.fullName ?? ""}`
        .toLowerCase()
        .includes(query);
      const isAssigned = Boolean(batch.courseId || batch.teacherId);
      const matchesAssignment =
        assignmentFilter === "all" ||
        (assignmentFilter === "assigned" ? isAssigned : !isAssigned);
      return matchesSearch && matchesAssignment;
    });
  }, [batches, courses, teachers, search, assignmentFilter]);

  const openAdd = () => {
    setEditing(null);
    setSubmitError(null);
    reset({ name: "", courseId: "", teacherId: "", startDate: "", endDate: "" });
    setModalOpen(true);
  };

  const openEdit = (batch: BatchRecord) => {
    setEditing(batch);
    setSubmitError(null);
    reset({
      name: batch.name,
      courseId: batch.courseId ?? "",
      teacherId: batch.teacherId ?? "",
      startDate: batch.startDate ?? "",
      endDate: batch.endDate ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: BatchFormValues) => {
    setSubmitError(null);
    try {
      const result = editing
        ? await updateBatch(editing.id, values)
        : await createBatch(values);
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      setBatches((current) =>
        editing
          ? current.map((batch) =>
              batch.id === result.data.id
                ? { ...result.data, studentCount: batch.studentCount }
                : batch
            )
          : [result.data, ...current]
      );
      setModalOpen(false);
      pushToast({
        title: editing ? "Batch updated" : "Batch created",
        description: `${result.data.name} was saved to this institute.`,
        variant: "success",
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save batch.");
    }
  };

  const refreshEnrolledStudents = async (batchId: string) => {
    setEnrollmentLoading(true);
    setEnrollmentError(null);
    try {
      const result = await listBatchStudents(batchId);
      if (!result.ok) {
        setEnrollmentError(result.error);
      } else {
        setEnrolledStudents(result.data);
      }
    } catch (error) {
      setEnrollmentError(
        error instanceof Error ? error.message : "Unable to load enrolled students."
      );
    } finally {
      setEnrollmentLoading(false);
    }
  };

  const openEnrollments = (batch: BatchRecord) => {
    setEnrollmentBatch(batch);
    setEnrollmentStudentId("");
    setEnrolledStudents([]);
    void refreshEnrolledStudents(batch.id);
  };

  const onEnrollStudent = async () => {
    if (!enrollmentBatch || !enrollmentStudentId) return;
    setIsSavingEnrollment(true);
    setEnrollmentError(null);
    try {
      const result = await enrollStudent(enrollmentBatch.id, enrollmentStudentId);
      if (!result.ok) {
        setEnrollmentError(result.error);
        return;
      }
      setBatches((current) =>
        current.map((batch) =>
          batch.id === enrollmentBatch.id
            ? { ...batch, studentCount: batch.studentCount + 1 }
            : batch
        )
      );
      setEnrollmentStudentId("");
      pushToast({ title: "Student enrolled", variant: "success" });
      await refreshEnrolledStudents(enrollmentBatch.id);
    } catch (error) {
      setEnrollmentError(error instanceof Error ? error.message : "Unable to enroll student.");
    } finally {
      setIsSavingEnrollment(false);
    }
  };

  const onRemoveEnrollment = async (student: BatchStudentRecord) => {
    if (!enrollmentBatch) return;
    const name = student.fullName ?? "this student";
    if (!window.confirm(`Remove ${name} from ${enrollmentBatch.name}?`)) return;

    setIsSavingEnrollment(true);
    setEnrollmentError(null);
    try {
      const result = await removeStudentEnrollment(enrollmentBatch.id, student.id);
      if (!result.ok) {
        setEnrollmentError(result.error);
        return;
      }
      setBatches((current) =>
        current.map((batch) =>
          batch.id === enrollmentBatch.id
            ? { ...batch, studentCount: Math.max(0, batch.studentCount - 1) }
            : batch
        )
      );
      pushToast({ title: "Enrollment removed", variant: "info" });
      await refreshEnrolledStudents(enrollmentBatch.id);
    } catch (error) {
      setEnrollmentError(error instanceof Error ? error.message : "Unable to remove enrollment.");
    } finally {
      setIsSavingEnrollment(false);
    }
  };

  const enrolledIds = new Set(enrolledStudents.map((student) => student.id));
  const availableStudents = students.filter((student) => !enrolledIds.has(student.id));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Batch Management"
          description="Schedule batches, assign courses and teachers, and manage student enrollments."
          actions={
            <Button variant="secondary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Create Batch
            </Button>
          }
        />

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Batch records store the name, course, teacher, and start/end dates. Timing, room,
          capacity, and status are not columns in the batches table.
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by batch, course, or teacher..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={assignmentFilter}
            onChange={(event) => setAssignmentFilter(event.target.value)}
            aria-label="Filter batches by assignment"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Batches</option>
            <option value="assigned">Has Course or Teacher</option>
            <option value="unassigned">No Course or Teacher</option>
          </select>
        </div>

        {isLoading ? (
          <LoadingState message="Loading batches, courses, teachers, and students..." />
        ) : loadError ? (
          <ErrorState
            message={loadError}
            onRetry={() => {
              setIsLoading(true);
              setLoadError(null);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={batches.length ? "No matching batches" : "No batches yet"}
            description={
              batches.length
                ? "No batches matched your search or assignment filter."
                : "Create a batch to begin scheduling institute cohorts."
            }
            actionLabel="Create Batch"
            onAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((batch) => {
              const course = courses.find((item) => item.id === batch.courseId);
              const teacher = teachers.find((item) => item.id === batch.teacherId);
              return (
                <div
                  key={batch.id}
                  className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-indigo-600">
                        {batch.courseId
                          ? (course?.name ?? "Course unavailable")
                          : "No course assigned"}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900">{batch.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(batch)}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                      title="Edit batch"
                      aria-label={`Edit ${batch.name}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 shrink-0 text-indigo-600" />
                      <span className="truncate font-medium text-slate-800">
                        {batch.teacherId
                          ? (teacher?.fullName ?? "Teacher unavailable")
                          : "No teacher assigned"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
                      <span>
                        {batch.startDate ? formatDate(batch.startDate) : "Start date not set"}
                        {batch.endDate ? ` – ${formatDate(batch.endDate)}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 shrink-0 text-indigo-600" />
                      <span>{batch.studentCount} enrolled</span>
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-slate-100 pt-3">
                    <Button variant="outline" size="sm" onClick={() => openEnrollments(batch)}>
                      <Users className="h-3.5 w-3.5" />
                      Manage Students
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Batch" : "Create New Batch"}
        subtitle="Course and teacher assignments are optional."
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {submitError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Batch Name</label>
              <input
                type="text"
                {...register("name")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign Course
              </label>
              <select
                {...register("courseId")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign Teacher
              </label>
              <select
                {...register("teacherId")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date</label>
              <input
                type="date"
                {...register("startDate")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.startDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.startDate.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">End Date</label>
              <input
                type="date"
                {...register("endDate")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.endDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.endDate.message}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editing ? "Save Changes" : "Create Batch"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(enrollmentBatch)}
        onClose={() => setEnrollmentBatch(null)}
        title={enrollmentBatch ? `Manage Students — ${enrollmentBatch.name}` : "Manage Students"}
        subtitle="Enrollment changes are saved to the institute database."
        size="lg"
      >
        {enrollmentError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <p role="alert">{enrollmentError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (enrollmentBatch) void refreshEnrolledStudents(enrollmentBatch.id);
              }}
            >
              Retry
            </Button>
          </div>
        )}
        {enrollmentLoading ? (
          <LoadingState message="Loading batch enrollments..." />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={enrollmentStudentId}
                onChange={(event) => setEnrollmentStudentId(event.target.value)}
                aria-label="Select student to enroll"
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Select a student to enroll</option>
                {availableStudents.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.fullName ?? "Unnamed student"}
                    {student.admissionNumber ? ` (${student.admissionNumber})` : ""}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                onClick={onEnrollStudent}
                isLoading={isSavingEnrollment}
                disabled={!enrollmentStudentId}
              >
                Enroll Student
              </Button>
            </div>
            {availableStudents.length === 0 && (
              <p className="text-xs text-slate-500">All institute students are already enrolled.</p>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Enrolled Students ({enrolledStudents.length})
              </h3>
              {enrolledStudents.length === 0 ? (
                <EmptyState
                  title="No students enrolled"
                  description="Choose an institute student above to enroll them in this batch."
                />
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {enrolledStudents.map((student) => (
                    <li
                      key={student.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {student.fullName ?? "Unnamed student"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {student.admissionNumber ?? student.email ?? student.id}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isSavingEnrollment}
                        onClick={() => void onRemoveEnrollment(student)}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
