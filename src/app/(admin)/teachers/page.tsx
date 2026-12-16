"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Edit2, Mail, Phone, Plus, Search } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { createTeacher, listTeachers, updateTeacher } from "./actions";
import type { TeacherRecord } from "./actions";
import { useData } from "@/lib/data-context";
import { getInitials } from "@/lib/utils";

const teacherSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z
    .string()
    .trim()
    .max(254, "Email must be 254 characters or fewer")
    .refine(
      (value) => !value || z.string().email().safeParse(value).success,
      "Enter a valid email address"
    ),
  phone: z
    .string()
    .trim()
    .max(24, "Phone number must be 24 characters or fewer")
    .refine(
      (value) => !value || (value.length >= 8 && /^[+()\d.\-\s]+$/.test(value)),
      "Enter a valid phone number"
    ),
  specialization: z.string().trim().max(100, "Specialization must be 100 characters or fewer"),
});

type TeacherFormValues = z.infer<typeof teacherSchema>;
const UNSPECIFIED_SPECIALIZATION = "__unspecified__";

export default function TeachersPage() {
  const { pushToast } = useData();
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
  });

  const loadTeachers = useCallback(async () => {
    try {
      const result = await listTeachers();
      if (!result.ok) {
        setLoadError(result.error);
      } else {
        setTeachers(result.data);
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load teachers.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void listTeachers()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setLoadError(result.error);
        } else {
          setTeachers(result.data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load teachers.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const specializations = useMemo(
    () =>
      Array.from(
        new Set(
          teachers
            .map((teacher) => teacher.specialization?.trim() ?? "")
            .filter((specialization) => specialization.length > 0)
        )
      ).sort((left, right) => left.localeCompare(right)),
    [teachers]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const matchesSearch = [
        teacher.fullName,
        teacher.specialization ?? "",
        teacher.email ?? "",
        teacher.phone ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
      const matchesSpecialization =
        specializationFilter === "all" ||
        (specializationFilter === UNSPECIFIED_SPECIALIZATION
          ? !teacher.specialization?.trim()
          : teacher.specialization === specializationFilter);
      return matchesSearch && matchesSpecialization;
    });
  }, [teachers, search, specializationFilter]);

  const openAdd = () => {
    setEditing(null);
    setSubmitError(null);
    reset({ fullName: "", email: "", phone: "", specialization: "" });
    setModalOpen(true);
  };

  const openEdit = (teacher: TeacherRecord) => {
    setEditing(teacher);
    setSubmitError(null);
    reset({
      fullName: teacher.fullName,
      email: teacher.email ?? "",
      phone: teacher.phone ?? "",
      specialization: teacher.specialization ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: TeacherFormValues) => {
    setSubmitError(null);
    try {
      const result = editing
        ? await updateTeacher(editing.id, values)
        : await createTeacher(values);

      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      setTeachers((current) =>
        editing
          ? current.map((teacher) => (teacher.id === result.data.id ? result.data : teacher))
          : [result.data, ...current]
      );
      setModalOpen(false);
      pushToast({
        title: editing ? "Teacher updated" : "Teacher added",
        description: `${result.data.fullName}'s saved details will be available after reload.`,
        variant: "success",
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save teacher details.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Teacher Management"
          description="Manage teacher names, contact details, and subject specializations."
          actions={
            <Button variant="secondary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Add Teacher
            </Button>
          }
        />

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Only full name, email, phone, and specialization are saved. Employee ID, qualification,
          experience, joining date, and status are not stored.
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, specialization, email, or phone..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={specializationFilter}
            onChange={(event) => setSpecializationFilter(event.target.value)}
            aria-label="Filter by specialization"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Specializations</option>
            {specializations.map((specialization) => (
              <option key={specialization} value={specialization}>
                {specialization}
              </option>
            ))}
            {teachers.some((teacher) => !teacher.specialization?.trim()) && (
              <option value={UNSPECIFIED_SPECIALIZATION}>Unspecified</option>
            )}
          </select>
        </div>

        {isLoading ? (
          <LoadingState message="Loading teacher directory..." />
        ) : loadError ? (
          <ErrorState
            message={loadError}
            onRetry={() => {
              setIsLoading(true);
              setLoadError(null);
              void loadTeachers();
            }}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={teachers.length ? "No matching teachers" : "No teachers yet"}
            description={
              teachers.length
                ? "No teachers matched your search or specialization filter."
                : "Add a teacher to this institute to start the directory."
            }
            actionLabel="Add Teacher"
            onAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((teacher) => (
              <div
                key={teacher.id}
                className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f172a] text-xs font-bold text-white">
                      {getInitials(teacher.fullName)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{teacher.fullName}</h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(teacher)}
                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                    title="Edit teacher"
                    aria-label={`Edit ${teacher.fullName}`}
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <span className="font-semibold">
                      {teacher.specialization || "No specialization specified"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.email || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.phone || "—"}
                    </span>
                  </div>
                  <span>
                    Added{" "}
                    {teacher.createdAt ? new Date(teacher.createdAt).toLocaleDateString() : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Teacher" : "Add New Teacher"}
        subtitle="Only name, contact details, and specialization can be saved."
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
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
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Specialization
              </label>
              <input
                type="text"
                {...register("specialization")}
                placeholder="e.g. Mathematics"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.specialization && (
                <p className="mt-1 text-xs text-rose-600">{errors.specialization.message}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editing ? "Save Changes" : "Add Teacher"}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
