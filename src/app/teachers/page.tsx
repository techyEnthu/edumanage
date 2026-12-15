"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Award,
  BookOpen,
  Edit2,
  Mail,
  Phone,
  Plus,
  Search,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { formatDate, getInitials } from "@/lib/utils";
import { Teacher } from "@/types";

const teacherSchema = z.object({
  employeeId: z.string().min(3, "Employee ID is required"),
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(8, "Valid phone number is required"),
  subject: z.string().min(2, "Subject is required"),
  qualification: z.string().min(2, "Qualification is required"),
  experienceYears: z.coerce.number().min(0, "Experience must be 0 or more"),
  joiningDate: z.string().min(1, "Joining date is required"),
  status: z.enum(["Active", "On Leave"]),
});

type TeacherFormValues = z.infer<typeof teacherSchema>;

export default function TeachersPage() {
  const { teachers, addTeacher, updateTeacher } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeacherFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(teacherSchema) as any,
  });

  const filtered = useMemo(() => {
    return teachers.filter((t) => {
      const matchesSearch =
        t.fullName.toLowerCase().includes(search.toLowerCase()) ||
        t.subject.toLowerCase().includes(search.toLowerCase()) ||
        t.employeeId.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [teachers, search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    reset({
      employeeId: `EMP-2026-0${teachers.length + 10}`,
      fullName: "",
      email: "",
      phone: "",
      subject: "",
      qualification: "",
      experienceYears: 3,
      joiningDate: new Date().toISOString().slice(0, 10),
      status: "Active",
    });
    setModalOpen(true);
  };

  const openEdit = (teacher: Teacher) => {
    setEditing(teacher);
    reset({
      employeeId: teacher.employeeId,
      fullName: teacher.fullName,
      email: teacher.email,
      phone: teacher.phone,
      subject: teacher.subject,
      qualification: teacher.qualification,
      experienceYears: teacher.experienceYears,
      joiningDate: teacher.joiningDate,
      status: teacher.status,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: TeacherFormValues) => {
    if (editing) {
      updateTeacher(editing.id, values);
    } else {
      addTeacher(values);
    }
    setModalOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Teacher Management"
          description="Manage faculty profiles, academic qualifications, subjects, and availability."
          actions={
            <Button variant="secondary" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              Add Teacher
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
              placeholder="Search by name, subject, or employee ID..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>

        {/* Teacher Cards */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No teachers found"
            description="No faculty members matched your search or filter criteria."
            actionLabel="Add Teacher"
            onAction={openAdd}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((teacher) => (
              <div
                key={teacher.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:shadow-sm transition-shadow space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f172a] text-xs font-bold text-white">
                      {getInitials(teacher.fullName)}
                    </div>
                    <div>
                      <p className="text-[11px] font-mono text-slate-400">
                        {teacher.employeeId}
                      </p>
                      <h3 className="text-base font-bold text-slate-900">{teacher.fullName}</h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadgeVariant(teacher.status)}>
                      {teacher.status}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => openEdit(teacher)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                      title="Edit teacher"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <BookOpen className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="font-semibold">{teacher.subject}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Award className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span>
                      {teacher.qualification} • {teacher.experienceYears} yrs exp.
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.email}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.phone}
                    </span>
                  </div>
                  <span>Joined {formatDate(teacher.joiningDate)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Teacher Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Faculty Member" : "Add New Teacher"}
        subtitle="Enter subject specialization, qualification, and contact details."
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employee ID
              </label>
              <input
                type="text"
                {...register("employeeId")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.employeeId && (
                <p className="mt-1 text-xs text-rose-600">{errors.employeeId.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                {...register("phone")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                {...register("subject")}
                placeholder="e.g. Cloud Architecture & DevOps"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.subject && (
                <p className="mt-1 text-xs text-rose-600">{errors.subject.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Qualification
              </label>
              <input
                type="text"
                {...register("qualification")}
                placeholder="e.g. M.Tech CS, IIT Delhi"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.qualification && (
                <p className="mt-1 text-xs text-rose-600">{errors.qualification.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                {...register("experienceYears")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Joining Date
              </label>
              <input
                type="date"
                {...register("joiningDate")}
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
                <option value="On Leave">On Leave</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              {editing ? "Save Changes" : "Add Teacher"}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
