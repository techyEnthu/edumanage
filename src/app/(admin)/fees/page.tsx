"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  History,
  IndianRupee,
  PlusCircle,
  Search,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { useData } from "@/lib/data-context";
import { formatCurrency, formatDate } from "@/lib/utils";
import { FeeRecord } from "@/types";
import { listCourses } from "../courses/actions";
import type { CourseRecord } from "../courses/actions";

const paymentSchema = z.object({
  amount: z.coerce.number().min(100, "Minimum payment amount is ₹100"),
  paidOn: z.string().min(1, "Payment date is required"),
  method: z.enum(["UPI", "Bank Transfer", "Card", "Cash"]),
  referenceNo: z.string().min(3, "Transaction reference is required"),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

export default function FeesPage() {
  const { fees, students, recordPayment } = useData();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [courseLoadError, setCourseLoadError] = useState<string | null>(null);
  const [courseLoadAttempt, setCourseLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [historyRecord, setHistoryRecord] = useState<FeeRecord | null>(null);
  const [payingRecord, setPayingRecord] = useState<FeeRecord | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(paymentSchema) as any,
  });

  useEffect(() => {
    let active = true;
    void listCourses()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setCourseLoadError(result.error);
        } else {
          setCourses(result.data);
          setCourseLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCourseLoadError(error instanceof Error ? error.message : "Unable to load courses.");
        }
      })
      .finally(() => {
        if (active) setIsLoadingCourses(false);
      });

    return () => {
      active = false;
    };
  }, [courseLoadAttempt]);

  const filtered = useMemo(() => {
    return fees.filter((f) => {
      const student = students.find((s) => s.id === f.studentId);
      const matchesSearch =
        f.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        (student?.fullName.toLowerCase().includes(search.toLowerCase()) ?? false) ||
        (student?.admissionNumber.toLowerCase().includes(search.toLowerCase()) ?? false);
      const matchesStatus = statusFilter === "All" || f.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [fees, students, search, statusFilter]);

  const totalCollected = fees.reduce((sum, f) => sum + f.paidAmount, 0);
  const totalPending = fees.reduce(
    (sum, f) => sum + Math.max(0, f.totalAmount - f.paidAmount),
    0
  );
  const overdueCount = fees.filter((f) => f.status === "Overdue").length;

  const openPayModal = (record: FeeRecord) => {
    const balance = Math.max(0, record.totalAmount - record.paidAmount);
    setPayingRecord(record);
    reset({
      amount: balance,
      paidOn: new Date().toISOString().slice(0, 10),
      method: "UPI",
      referenceNo: `TXN-${record.payments.length + 101}`,
    });
  };

  const onSubmitPayment = (values: PaymentFormValues) => {
    if (!payingRecord) return;
    recordPayment(payingRecord.id, values);
    setPayingRecord(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Fees & Billing"
          description="Track student tuition invoices, due dates, pending balances, and payment history."
        />

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Course names are loaded from Supabase. Fee invoices, payment changes, and student details
          on this page still use demo data and are not persisted.
        </div>
        {courseLoadError && (
          <ErrorState
            message={courseLoadError}
            onRetry={() => {
              setCourseLoadError(null);
              setIsLoadingCourses(true);
              setCourseLoadAttempt((attempt) => attempt + 1);
            }}
          />
        )}

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Collected"
            value={formatCurrency(totalCollected)}
            subtitle="Verified payments"
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            label="Pending Receivables"
            value={formatCurrency(totalPending)}
            subtitle="Across open invoices"
            icon={IndianRupee}
            accent="amber"
          />
          <StatCard
            label="Overdue Invoices"
            value={overdueCount}
            subtitle="Past due date"
            icon={AlertTriangle}
            accent="rose"
          />
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice #, student name, or admission no..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        {/* Fee Records Table */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No fee records found"
            description="No invoices matched your search or status filter."
          />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Invoice #</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Paid / Total</th>
                    <th className="px-5 py-3.5">Due Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((record) => {
                    const student = students.find((s) => s.id === record.studentId);
                    const course = courses.find((item) => item.id === record.courseId);
                    const balance = Math.max(0, record.totalAmount - record.paidAmount);
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                          {record.invoiceNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {student?.fullName ?? "Student"}
                          </p>
                          <p className="text-xs text-slate-500">{student?.admissionNumber}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">
                          {course?.name ??
                            (isLoadingCourses
                              ? "Loading course..."
                              : courseLoadError
                                ? "Course data unavailable"
                                : "No matching institute course")}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <span className="font-bold text-slate-900">
                            {formatCurrency(record.paidAmount)}
                          </span>{" "}
                          <span className="text-slate-400">
                            / {formatCurrency(record.totalAmount)}
                          </span>
                          {balance > 0 && (
                            <p className="text-[11px] text-amber-600 font-medium">
                              Due: {formatCurrency(balance)}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {formatDate(record.dueDate)}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={getStatusBadgeVariant(record.status)}>
                            {record.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setHistoryRecord(record)}
                            >
                              <History className="h-3.5 w-3.5" />
                              History
                            </Button>
                            {balance > 0 && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openPayModal(record)}
                              >
                                <PlusCircle className="h-3.5 w-3.5" />
                                Pay
                              </Button>
                            )}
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

      {/* Payment History Modal */}
      <Modal
        isOpen={Boolean(historyRecord)}
        onClose={() => setHistoryRecord(null)}
        title="Payment History"
        subtitle={historyRecord?.invoiceNumber}
        size="md"
      >
        {historyRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-center text-xs border border-slate-100">
              <div>
                <p className="text-slate-500">Total</p>
                <p className="font-bold text-slate-900">
                  {formatCurrency(historyRecord.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Paid</p>
                <p className="font-bold text-emerald-600">
                  {formatCurrency(historyRecord.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Balance</p>
                <p className="font-bold text-amber-600">
                  {formatCurrency(
                    Math.max(0, historyRecord.totalAmount - historyRecord.paidAmount)
                  )}
                </p>
              </div>
            </div>

            {historyRecord.payments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No transactions recorded for this invoice yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {historyRecord.payments.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{formatCurrency(tx.amount)}</p>
                        <p className="text-slate-500">
                          {tx.method} • {tx.referenceNo}
                        </p>
                      </div>
                    </div>
                    <span className="text-slate-400">{formatDate(tx.paidOn)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={Boolean(payingRecord)}
        onClose={() => setPayingRecord(null)}
        title="Record Fee Payment"
        subtitle={payingRecord?.invoiceNumber}
        size="sm"
      >
        <form onSubmit={handleSubmit(onSubmitPayment)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              {...register("amount")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-rose-600">{errors.amount.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Method
            </label>
            <select
              {...register("method")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Date
            </label>
            <input
              type="date"
              {...register("paidOn")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reference Number
            </label>
            <input
              type="text"
              {...register("referenceNo")}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.referenceNo && (
              <p className="mt-1 text-xs text-rose-600">{errors.referenceNo.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => setPayingRecord(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
