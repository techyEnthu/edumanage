"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Edit2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  User,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, LoadingState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { Student, StudentStatus } from "@/types";

const studentSchema = z.object({
  admissionNumber: z.string().min(3, "Admission number is required"),
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(8, "Valid phone number is required"),
  guardianName: z.string().min(2, "Guardian name is required"),
  guardianPhone: z.string().min(8, "Guardian phone is required"),
  courseId: z.string().min(1, "Select a course"),
  batchId: z.string().min(1, "Select a batch"),
  enrollmentDate: z.string().min(1, "Enrollment date is required"),
  status: z.enum(["Active", "Inactive", "Graduated"]),
  address: z.string().min(4, "Address is required"),
});

type StudentFormValues = z.infer<typeof studentSchema>;

export default function StudentsPage() {
  const {
    students,
    courses,
    batches,
    fees,
    isRefreshing,
    addStudent,
    updateStudent,
  } = useData();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [courseFilter, setCourseFilter] = useState<string>("All");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
  });

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesSearch =
        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.admissionNumber.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || s.status === statusFilter;
      const matchesCourse = courseFilter === "All" || s.courseId === courseFilter;
      return matchesSearch && matchesStatus && matchesCourse;
    });
  }, [students, search, statusFilter, courseFilter]);

  const openAddModal = () => {
    setEditingStudent(null);
    reset({
      admissionNumber: `ADM-2026-0${students.length + 110}`,
      fullName: "",
      email: "",
      phone: "",
      guardianName: "",
      guardianPhone: "",
      courseId: courses[0]?.id ?? "",
      batchId: batches[0]?.id ?? "",
      enrollmentDate: new Date().toISOString().slice(0, 10),
      status: "Active",
      address: "",
    });
    setFormModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    reset({
      admissionNumber: student.admissionNumber,
      fullName: student.fullName,
      email: student.email,
      phone: student.phone,
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      courseId: student.courseId,
      batchId: student.batchId,
      enrollmentDate: student.enrollmentDate,
      status: student.status,
      address: student.address,
    });
    setFormModalOpen(true);
  };

  const onSubmit = (values: StudentFormValues) => {
    if (editingStudent) {
      updateStudent(editingStudent.id, values);
    } else {
      addStudent(values);
    }
    setFormModalOpen(false);
  };

  const viewingCourse = courses.find((c) => c.id === viewingStudent?.courseId);
  const viewingBatch = batches.find((b) => b.id === viewingStudent?.batchId);
  const viewingFee = fees.find((f) => f.studentId === viewingStudent?.id);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Student Management"
          description="Manage admissions, course & batch assignments, and student status."
          actions={
            <Button variant="secondary" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Student
            </Button>
          }
        />

        {/* Search & Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, admission no, or email..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {(["Active", "Inactive", "Graduated"] as StudentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        {isRefreshing ? (
          <LoadingState message="Loading student directory..." />
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            title="No matching students"
            description="Try adjusting your search query or filters, or enroll a new student."
            actionLabel="Add Student"
            onAction={openAddModal}
          />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Admission No</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Course & Batch</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Attendance</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const course = courses.find((c) => c.id === student.courseId);
                    const batch = batches.find((b) => b.id === student.batchId);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700">
                          {student.admissionNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                              {getInitials(student.fullName)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">{student.fullName}</p>
                              <p className="text-xs text-slate-500">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="text-xs font-semibold text-slate-800">
                            {course?.title ?? "—"}
                          </p>
                          <p className="text-xs text-slate-500">{batch?.name ?? "Unassigned"}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">{student.phone}</td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">
                          {student.attendancePercentage}%
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={getStatusBadgeVariant(student.status)}>
                            {student.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingStudent(student)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                              title="Edit student"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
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

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingStudent ? "Edit Student Profile" : "Enroll New Student"}
        subtitle="Enter admission details, guardian contact, and course/batch assignment."
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admission Number
              </label>
              <input
                type="text"
                {...register("admissionNumber")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.admissionNumber && (
                <p className="mt-1 text-xs text-rose-600">{errors.admissionNumber.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                {...register("fullName")}
                placeholder="e.g. Riya Sharma"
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
                placeholder="student@edumanage.in"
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
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Guardian Name
              </label>
              <input
                type="text"
                {...register("guardianName")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.guardianName && (
                <p className="mt-1 text-xs text-rose-600">{errors.guardianName.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Guardian Phone
              </label>
              <input
                type="text"
                {...register("guardianPhone")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              {errors.guardianPhone && (
                <p className="mt-1 text-xs text-rose-600">{errors.guardianPhone.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Batch</label>
              <select
                {...register("batchId")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enrollment Date
              </label>
              <input
                type="date"
                {...register("enrollmentDate")}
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
                <option value="Inactive">Inactive</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
            <input
              type="text"
              {...register("address")}
              placeholder="Street, City"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.address && (
              <p className="mt-1 text-xs text-rose-600">{errors.address.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={isSubmitting}>
              {editingStudent ? "Save Changes" : "Enroll Student"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Student Details Modal */}
      <Modal
        isOpen={Boolean(viewingStudent)}
        onClose={() => setViewingStudent(null)}
        title="Student Profile Details"
        subtitle={viewingStudent?.admissionNumber}
        size="md"
      >
        {viewingStudent && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {getInitials(viewingStudent.fullName)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {viewingStudent.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enrolled {formatDate(viewingStudent.enrollmentDate)}
                  </p>
                </div>
              </div>
              <Badge variant={getStatusBadgeVariant(viewingStudent.status)}>
                {viewingStudent.status}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="text-slate-700 truncate">{viewingStudent.email}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <Phone className="h-4 w-4 text-slate-400" />
                <span className="text-slate-700">{viewingStudent.phone}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <User className="h-4 w-4 text-slate-400" />
                <span className="text-slate-700">
                  Guardian: {viewingStudent.guardianName} ({viewingStudent.guardianPhone})
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-100 p-3">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span className="text-slate-700">{viewingStudent.address}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Course</span>
                <span className="font-semibold text-slate-900">{viewingCourse?.title ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Batch</span>
                <span className="font-semibold text-slate-900">
                  {viewingBatch?.name ?? "—"} ({viewingBatch?.timing ?? ""})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Attendance</span>
                <span className="font-semibold text-emerald-600">
                  {viewingStudent.attendancePercentage}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Status</span>
                <span className="font-semibold text-slate-900">
                  {viewingFee
                    ? `${formatCurrency(viewingFee.paidAmount)} / ${formatCurrency(
                        viewingFee.totalAmount
                      )} (${viewingFee.status})`
                    : "No invoice"}
                </span>
              </div>
            </div>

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
                Edit Profile
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
