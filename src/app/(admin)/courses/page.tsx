"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Edit2, Plus, Search } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { createCourse, listCourses, updateCourse } from "./actions";
import type { CourseRecord } from "./actions";
import { useData } from "@/lib/data-context";

const courseSchema = z.object({
  name: z.string().trim().min(2, "Course name must be at least 2 characters").max(200),
  description: z.string().trim().max(5000, "Description must be 5000 characters or fewer"),
});

type CourseFormValues = z.infer<typeof courseSchema>;

export default function CoursesPage() {
  const { pushToast } = useData();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [descriptionFilter, setDescriptionFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseRecord | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
  });

  useEffect(() => {
    let active = true;
    void listCourses()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setLoadError(result.error);
        } else {
          setCourses(result.data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load courses.");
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
    return courses.filter((course) => {
      const matchesSearch = `${course.name} ${course.description ?? ""}`
        .toLowerCase()
        .includes(query);
      const hasDescription = Boolean(course.description?.trim());
      const matchesDescription =
        descriptionFilter === "all" ||
        (descriptionFilter === "with-description" ? hasDescription : !hasDescription);
      return matchesSearch && matchesDescription;
    });
  }, [courses, descriptionFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setSubmitError(null);
    reset({ name: "", description: "" });
    setModalOpen(true);
  };

  const openEdit = (course: CourseRecord) => {
    setEditing(course);
    setSubmitError(null);
    reset({ name: course.name, description: course.description ?? "" });
    setModalOpen(true);
  };

  const onSubmit = async (values: CourseFormValues) => {
    setSubmitError(null);
    try {
      const result = editing
        ? await updateCourse(editing.id, values)
        : await createCourse(values);

      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      setCourses((current) =>
        editing
          ? current.map((course) => (course.id === result.data.id ? result.data : course))
          : [result.data, ...current]
      );
      setModalOpen(false);
      pushToast({
        title: editing ? "Course updated" : "Course created",
        description: `${result.data.name} was saved to this institute.`,
        variant: "success",
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save course.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Course Management"
          description="Manage course names and descriptions for this institute."
          actions={
            <Button variant="secondary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Add Course
            </Button>
          }
        />

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Only course name and description are stored. Fees, duration, category, and status are not
          available in the courses table.
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by course name or description..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={descriptionFilter}
            onChange={(event) => setDescriptionFilter(event.target.value)}
            aria-label="Filter by description"
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Courses</option>
            <option value="with-description">With Description</option>
            <option value="without-description">Without Description</option>
          </select>
        </div>

        {isLoading ? (
          <LoadingState message="Loading courses..." />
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
            title={courses.length ? "No matching courses" : "No courses yet"}
            description={
              courses.length
                ? "No courses matched your search or description filter."
                : "Add a course to this institute to start its course directory."
            }
            actionLabel="Add Course"
            onAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                      title="Edit course"
                      aria-label={`Edit ${course.name}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{course.name}</h3>
                    <p className="mt-1.5 line-clamp-4 text-xs leading-relaxed text-slate-600">
                      {course.description || "No description provided."}
                    </p>
                  </div>
                </div>
                <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                  Added{" "}
                  {course.createdAt ? new Date(course.createdAt).toLocaleDateString() : "—"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Course" : "Create New Course"}
        subtitle="Only course name and description can be saved."
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {submitError}
            </p>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Course Name</label>
            <input
              type="text"
              {...register("name")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={4}
              {...register("description")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editing ? "Save Changes" : "Create Course"}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
