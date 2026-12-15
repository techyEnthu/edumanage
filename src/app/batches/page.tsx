"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  Clock,
  Edit2,
  MapPin,
  Plus,
  Search,
  UserCheck,
  Users,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { formatDate } from "@/lib/utils";
import { Batch } from "@/types";

const batchSchema = z.object({
  name: z.string().min(3, "Batch name is required"),
  courseId: z.string().min(1, "Select a course"),
  teacherId: z.string().min(1, "Assign a teacher"),
  timing: z.string().min(3, "Batch timing is required"),
  days: z.string().min(2, "Schedule days are required"),
  room: z.string().min(2, "Room or mode is required"),
  capacity: z.coerce.number().min(5, "Capacity must be at least 5"),
  startDate: z.string().min(1, "Start date is required"),
  status: z.enum(["Active", "Upcoming", "Completed"]),
});

type BatchFormValues = z.infer<typeof batchSchema>;

export default function BatchesPage() {
  const { batches, courses, teachers, addBatch, updateBatch } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BatchFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(batchSchema) as any,
  });

  const filtered = useMemo(() => {
    return batches.filter((b) => {
      const course = courses.find((c) => c.id === b.courseId);
      const teacher = teachers.find((t) => t.id === b.teacherId);
      const matchesSearch =
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        (course?.title.toLowerCase().includes(search.toLowerCase()) ?? false) ||
        (teacher?.fullName.toLowerCase().includes(search.toLowerCase()) ?? false);
      const matchesStatus = statusFilter === "All" || b.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [batches, courses, teachers, search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    reset({
      name: "",
      courseId: courses[0]?.id ?? "",
      teacherId: teachers[0]?.id ?? "",
      timing: "10:00 AM – 12:00 PM",
      days: "Mon, Wed, Fri",
      room: "Lab 202",
      capacity: 25,
      startDate: new Date().toISOString().slice(0, 10),
      status: "Upcoming",
    });
    setModalOpen(true);
  };

  const openEdit = (batch: Batch) => {
    setEditing(batch);
    reset({
      name: batch.name,
      courseId: batch.courseId,
      teacherId: batch.teacherId,
      timing: batch.timing,
      days: batch.days,
      room: batch.room,
      capacity: batch.capacity,
      startDate: batch.startDate,
      status: batch.status,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: BatchFormValues) => {
    if (editing) {
      updateBatch(editing.id, values);
    } else {
      addBatch(values);
    }
    setModalOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Batch Management"
          description="Schedule cohorts, assign courses and faculty, and monitor seat capacity."
          actions={
            <Button variant="secondary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Create Batch
            </Button>
          }
        />

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by batch, course, or teacher..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Batches</option>
            <option value="Active">Active</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No batches found"
            description="Create a batch to assign courses, instructors, and class timings."
            actionLabel="Create Batch"
            onAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((batch) => {
              const course = courses.find((c) => c.id === batch.courseId);
              const teacher = teachers.find((t) => t.id === batch.teacherId);
              const fillPercent = Math.min(
                100,
                Math.round((batch.studentCount / Math.max(1, batch.capacity)) * 100)
              );

              return (
                <div
                  key={batch.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-indigo-600">
                        {course?.code ?? "COURSE"} • {course?.title ?? "Unassigned"}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900">{batch.name}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={getStatusBadgeVariant(batch.status)}>{batch.status}</Badge>
                      <button
                        type="button"
                        onClick={() => openEdit(batch)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                        title="Edit batch"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span className="truncate font-medium text-slate-800">
                        {teacher?.fullName ?? "Unassigned"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span>{batch.timing}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span>
                        {batch.days} • Starts {formatDate(batch.startDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-indigo-600 shrink-0" />
                      <span>{batch.room}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        Student Capacity
                      </span>
                      <span className="font-semibold text-slate-900">
                        {batch.studentCount} / {batch.capacity} students
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Batch Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Batch" : "Create New Batch"}
        subtitle="Assign course, instructor, timing, and seat capacity."
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Batch Name
              </label>
              <input
                type="text"
                {...register("name")}
                placeholder="e.g. FSWD Evening Beta"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign Course
              </label>
              <select
                {...register("courseId")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign Teacher
              </label>
              <select
                {...register("teacherId")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Batch Timing
              </label>
              <input
                type="text"
                {...register("timing")}
                placeholder="09:00 AM – 11:30 AM"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Schedule Days
              </label>
              <input
                type="text"
                {...register("days")}
                placeholder="Mon, Wed, Fri"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Room / Mode
              </label>
              <input
                type="text"
                {...register("room")}
                placeholder="Lab 201 / Hybrid"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                {...register("capacity")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                {...register("startDate")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                {...register("status")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              {editing ? "Save Changes" : "Create Batch"}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
