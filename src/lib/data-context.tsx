"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import {
  INITIAL_ACTIVITIES,
  INITIAL_ATTENDANCE,
  INITIAL_BATCHES,
  INITIAL_COURSES,
  INITIAL_FEES,
  INITIAL_NOTICES,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
} from "@/data/mock-data";
import { generateId } from "@/lib/utils";
import {
  ActivityLog,
  AttendanceRecord,
  AttendanceStatus,
  Batch,
  Course,
  FeeRecord,
  Notice,
  NoticePublishStatus,
  PaymentTransaction,
  Student,
  Teacher,
} from "@/types";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "error" | "info";
}

interface DataContextValue {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  batches: Batch[];
  attendance: AttendanceRecord[];
  fees: FeeRecord[];
  notices: Notice[];
  activities: ActivityLog[];
  toasts: ToastMessage[];
  simulatedError: string | null;
  isRefreshing: boolean;
  triggerRefresh: () => Promise<void>;
  setSimulatedError: (msg: string | null) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;

  // Student mutations
  addStudent: (data: Omit<Student, "id" | "attendancePercentage">) => void;
  updateStudent: (id: string, data: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  // Teacher mutations
  addTeacher: (data: Omit<Teacher, "id">) => void;
  updateTeacher: (id: string, data: Partial<Teacher>) => void;

  // Course mutations
  addCourse: (data: Omit<Course, "id">) => void;
  updateCourse: (id: string, data: Partial<Course>) => void;

  // Batch mutations
  addBatch: (data: Omit<Batch, "id" | "studentCount">) => void;
  updateBatch: (id: string, data: Partial<Batch>) => void;

  // Attendance mutations
  saveBatchAttendance: (
    batchId: string,
    date: string,
    entries: Array<{ studentId: string; status: AttendanceStatus }>
  ) => void;

  // Fee mutations
  recordPayment: (
    feeRecordId: string,
    payment: Omit<PaymentTransaction, "id" | "feeRecordId">
  ) => void;

  // Notice mutations
  addNotice: (data: Omit<Notice, "id" | "createdAt">) => void;
  toggleNoticePublish: (id: string) => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

/**
 * Centralized frontend state store backed by mock data.
 * Designed with clean async-ready action signatures for future Supabase integration.
 */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [teachers, setTeachers] = useState<Teacher[]>(INITIAL_TEACHERS);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [batches, setBatches] = useState<Batch[]>(INITIAL_BATCHES);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [fees, setFees] = useState<FeeRecord[]>(INITIAL_FEES);
  const [notices, setNotices] = useState<Notice[]>(INITIAL_NOTICES);
  const [activities, setActivities] = useState<ActivityLog[]>(INITIAL_ACTIVITIES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [simulatedError, setSimulatedError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = generateId("toast");
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const addActivity = useCallback(
    (title: string, description: string, type: ActivityLog["type"]) => {
      setActivities((prev) => [
        {
          id: generateId("act"),
          title,
          description,
          timestamp: "Just now",
          type,
        },
        ...prev.slice(0, 11),
      ]);
    },
    []
  );

  const triggerRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setSimulatedError(null);
    await new Promise((r) => setTimeout(r, 500));
    setIsRefreshing(false);
    pushToast({ title: "Data synced", description: "Latest institute snapshot loaded.", variant: "info" });
  }, [pushToast]);

  const addStudent = useCallback(
    (data: Omit<Student, "id" | "attendancePercentage">) => {
      const newStudent: Student = {
        ...data,
        id: generateId("std"),
        attendancePercentage: 100,
      };
      setStudents((prev) => [newStudent, ...prev]);
      setBatches((prev) =>
        prev.map((b) =>
          b.id === data.batchId ? { ...b, studentCount: b.studentCount + 1 } : b
        )
      );
      const course = courses.find((c) => c.id === data.courseId);
      if (course) {
        setFees((prev) => [
          {
            id: generateId("fee"),
            invoiceNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            studentId: newStudent.id,
            courseId: course.id,
            totalAmount: course.fee,
            paidAmount: 0,
            dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            status: "Pending",
            payments: [],
          },
          ...prev,
        ]);
      }
      addActivity(
        "New student enrolled",
        `${data.fullName} (${data.admissionNumber}) added to institute`,
        "enrollment"
      );
      pushToast({ title: "Student added", description: `${data.fullName} has been enrolled.`, variant: "success" });
    },
    [addActivity, courses, pushToast]
  );

  const updateStudent = useCallback(
    (id: string, data: Partial<Student>) => {
      setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      pushToast({ title: "Student updated", description: "Profile changes saved.", variant: "success" });
    },
    [pushToast]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      const target = students.find((s) => s.id === id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      if (target) {
        setBatches((prev) =>
          prev.map((b) =>
            b.id === target.batchId ? { ...b, studentCount: Math.max(0, b.studentCount - 1) } : b
          )
        );
      }
      pushToast({ title: "Student removed", description: target?.fullName, variant: "info" });
    },
    [pushToast, students]
  );

  const addTeacher = useCallback(
    (data: Omit<Teacher, "id">) => {
      setTeachers((prev) => [{ ...data, id: generateId("tch") }, ...prev]);
      pushToast({ title: "Teacher added", description: `${data.fullName} added to faculty.`, variant: "success" });
    },
    [pushToast]
  );

  const updateTeacher = useCallback(
    (id: string, data: Partial<Teacher>) => {
      setTeachers((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
      pushToast({ title: "Teacher updated", description: "Faculty details saved.", variant: "success" });
    },
    [pushToast]
  );

  const addCourse = useCallback(
    (data: Omit<Course, "id">) => {
      setCourses((prev) => [{ ...data, id: generateId("crs") }, ...prev]);
      pushToast({ title: "Course created", description: `${data.title} is now available.`, variant: "success" });
    },
    [pushToast]
  );

  const updateCourse = useCallback(
    (id: string, data: Partial<Course>) => {
      setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
      pushToast({ title: "Course updated", description: "Curriculum & fee details saved.", variant: "success" });
    },
    [pushToast]
  );

  const addBatch = useCallback(
    (data: Omit<Batch, "id" | "studentCount">) => {
      setBatches((prev) => [{ ...data, id: generateId("bat"), studentCount: 0 }, ...prev]);
      addActivity("New batch scheduled", `${data.name} (${data.timing})`, "batch");
      pushToast({ title: "Batch created", description: `${data.name} scheduled.`, variant: "success" });
    },
    [addActivity, pushToast]
  );

  const updateBatch = useCallback(
    (id: string, data: Partial<Batch>) => {
      setBatches((prev) => prev.map((b) => (b.id === id ? { ...b, ...data } : b)));
      pushToast({ title: "Batch updated", description: "Schedule & assignment saved.", variant: "success" });
    },
    [pushToast]
  );

  const saveBatchAttendance = useCallback(
    (
      batchId: string,
      date: string,
      entries: Array<{ studentId: string; status: AttendanceStatus }>
    ) => {
      setAttendance((prev) => {
        const filtered = prev.filter(
          (r) => !(r.batchId === batchId && r.date === date)
        );
        const created: AttendanceRecord[] = entries.map((e) => ({
          id: generateId("att"),
          studentId: e.studentId,
          batchId,
          date,
          status: e.status,
        }));
        return [...created, ...filtered];
      });

      const batchName = batches.find((b) => b.id === batchId)?.name ?? "Batch";
      const presentCount = entries.filter((e) => e.status === "Present" || e.status === "Late").length;
      addActivity(
        "Attendance submitted",
        `${batchName}: ${presentCount}/${entries.length} present on ${date}`,
        "attendance"
      );
      pushToast({
        title: "Attendance saved",
        description: `Recorded for ${entries.length} students on ${date}.`,
        variant: "success",
      });
    },
    [addActivity, batches, pushToast]
  );

  const recordPayment = useCallback(
    (feeRecordId: string, payment: Omit<PaymentTransaction, "id" | "feeRecordId">) => {
      setFees((prev) =>
        prev.map((record) => {
          if (record.id !== feeRecordId) return record;
          const nextPaid = Math.min(record.totalAmount, record.paidAmount + payment.amount);
          const nextStatus =
            nextPaid >= record.totalAmount ? "Paid" : nextPaid > 0 ? "Partial" : record.status;
          const newTx: PaymentTransaction = {
            ...payment,
            id: generateId("pay"),
            feeRecordId,
          };
          return {
            ...record,
            paidAmount: nextPaid,
            status: nextStatus,
            payments: [newTx, ...record.payments],
          };
        })
      );
      addActivity(
        "Fee payment recorded",
        `Payment of ₹${payment.amount.toLocaleString("en-IN")} via ${payment.method}`,
        "payment"
      );
      pushToast({
        title: "Payment recorded",
        description: `₹${payment.amount.toLocaleString("en-IN")} applied to invoice.`,
        variant: "success",
      });
    },
    [addActivity, pushToast]
  );

  const addNotice = useCallback(
    (data: Omit<Notice, "id" | "createdAt">) => {
      const created: Notice = {
        ...data,
        id: generateId("ntc"),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setNotices((prev) => [created, ...prev]);
      if (data.publishStatus === "Published") {
        addActivity("Notice published", `${data.title} (${data.audience})`, "notice");
      }
      pushToast({
        title: data.publishStatus === "Published" ? "Notice published" : "Draft saved",
        description: data.title,
        variant: "success",
      });
    },
    [addActivity, pushToast]
  );

  const toggleNoticePublish = useCallback(
    (id: string) => {
      setNotices((prev) =>
        prev.map((n) => {
          if (n.id !== id) return n;
          const next: NoticePublishStatus =
            n.publishStatus === "Published" ? "Draft" : "Published";
          return { ...n, publishStatus: next };
        })
      );
      pushToast({ title: "Notice status updated", variant: "info" });
    },
    [pushToast]
  );

  return (
    <DataContext.Provider
      value={{
        students,
        teachers,
        courses,
        batches,
        attendance,
        fees,
        notices,
        activities,
        toasts,
        simulatedError,
        isRefreshing,
        triggerRefresh,
        setSimulatedError,
        pushToast,
        dismissToast,
        addStudent,
        updateStudent,
        deleteStudent,
        addTeacher,
        updateTeacher,
        addCourse,
        updateCourse,
        addBatch,
        updateBatch,
        saveBatchAttendance,
        recordPayment,
        addNotice,
        toggleNoticePublish,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within a DataProvider");
  }
  return ctx;
}
