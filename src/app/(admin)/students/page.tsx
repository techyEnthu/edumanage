"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Edit2, Eye, Mail, Phone, Plus, Search } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { createStudent, listStudents, updateStudent } from "./actions";
import type { StudentRecord } from "./actions";
import { useData } from "@/lib/data-context";
import { getInitials } from "@/lib/utils";

const studentSchema = z.object({
  admissionNumber: z.string().trim().min(3, "Admission number must be at least 3 characters"),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(8, "Phone number must be at least 8 characters"),
});

type StudentFormValues = z.infer<typeof studentSchema>;

export default function StudentsPage() {
  const { pushToast } = useData();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [viewingStudent, setViewingStudent] = useState<StudentRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
  });

  const loadStudents = useCallback(async () => {
    try {
      const result = await listStudents();
      if (!result.ok) {
        setLoadError(result.error);
      } else {
        setStudents(result.data);
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load students.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void listStudents()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setLoadError(result.error);
        } else {
          setStudents(result.data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load students.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [
        student.fullName ?? "",
        student.admissionNumber ?? "",
        student.email ?? "",
        student.phone ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [students, search]);

  const openAddModal = () => {
    setEditingStudent(null);
    setSubmitError(null);
    reset({ admissionNumber: "", fullName: "", email: "", phone: "" });
    setFormModalOpen(true);
  };

  const openEditModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setSubmitError(null);
    reset({
      admissionNumber: student.admissionNumber ?? "",
      fullName: student.fullName ?? "",
      email: student.email ?? "",
      phone: student.phone ?? "",
    });
    setFormModalOpen(true);
  };

  const onSubmit = async (values: StudentFormValues) => {
    setSubmitError(null);
    try {
      const result = editingStudent
        ? await updateStudent(editingStudent.id, values)
        : await createStudent(values);

      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      setStudents((current) =>
        editingStudent
          ? current.map((student) => (student.id === result.data.id ? result.data : student))
          : [result.data, ...current]
      );
      setFormModalOpen(false);
      pushToast({
        title: editingStudent ? "Student updated" : "Student added",
        description: `${result.data.fullName ?? "Student"}'s saved details are available after reload.`,
        variant: "success",
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save student details.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Student Management"
          description="Manage student admission details and contact information."
          actions={
            <Button variant="secondary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Student
            </Button>
          }
        />

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Only admission number, name, email, and phone are currently saved. Guardian details,
          course and batch assignments, enrollment date, status, attendance, address, and fee
          information are not yet supported by the students table.
        </div>

        <div className="flex items-center rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, admission no, email, or phone..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <LoadingState message="Loading student directory..." />
        ) : loadError ? (
          <ErrorState
            message={loadError}
            onRetry={() => {
              setIsLoading(true);
              setLoadError(null);
              void loadStudents();
            }}
          />
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            title={students.length ? "No matching students" : "No students yet"}
            description={
              students.length
                ? "Try another search, or enroll a student."
                : "Add a student to this institute to start the directory."
            }
            actionLabel="Add Student"
            onAction={openAddModal}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Admission No</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Added</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700">
                        {student.admissionNumber || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                            {getInitials(student.fullName ?? "")}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {student.fullName || "—"}
                            </p>
                            <p className="text-xs text-slate-500">{student.email || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {student.phone || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {student.createdAt
                          ? new Date(student.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingStudent(student)}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="View saved details"
                            aria-label={`View ${student.fullName ?? "student"}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                            title="Edit student"
                            aria-label={`Edit ${student.fullName ?? "student"}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingStudent ? "Edit Student Details" : "Enroll New Student"}
        subtitle="Only details supported by the current students table can be saved."
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {submitError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Admission Number
              </label>
              <input
                {...register("admissionNumber")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.admissionNumber && (
                <p className="mt-1 text-xs text-rose-600">{errors.admissionNumber.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                {...register("fullName")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                {...register("email")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="tel"
                {...register("phone")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
              )}
            </div>
          </div>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Guardian details, course/batch assignment, enrollment date, status, attendance,
            address, and fees are not saved because those fields are not currently supported.
          </p>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
            <Button variant="outline" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editingStudent ? "Save Changes" : "Enroll Student"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        title="Student Details"
        subtitle={viewingStudent?.admissionNumber ?? undefined}
        size="md"
      >
        {viewingStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                {getInitials(viewingStudent.fullName ?? "")}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {viewingStudent.fullName || "—"}
                </h3>
                <p className="text-xs text-slate-500">
                  Added{" "}
                  {viewingStudent.createdAt
                    ? new Date(viewingStudent.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="truncate text-slate-700">{viewingStudent.email || "—"}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <Phone className="h-4 w-4 text-slate-400" />
                <span className="text-slate-700">{viewingStudent.phone || "—"}</span>
              </div>
            </div>
            <p className="text-xs text-amber-800">
              Additional profile, course, attendance, and fee information is not yet supported.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setViewingStudent(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const target = viewingStudent;
                  setViewingStudent(null);
                  openEditModal(target);
                }}
              >
                Edit Details
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
