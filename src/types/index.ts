export type UserRole = "admin" | "teacher" | "student";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  /** Linked entity ID for teacher/student role views */
  entityId?: string;
}

export type StudentStatus = "Active" | "Inactive" | "Graduated";

export interface Student {
  id: string;
  admissionNumber: string;
  fullName: string;
  email: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  courseId: string;
  batchId: string;
  enrollmentDate: string;
  status: StudentStatus;
  attendancePercentage: number;
  address: string;
}

export type TeacherStatus = "Active" | "On Leave";

export interface Teacher {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  qualification: string;
  experienceYears: number;
  joiningDate: string;
  status: TeacherStatus;
}

export type CourseStatus = "Active" | "Archived";

export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  durationMonths: number;
  fee: number;
  category: string;
  status: CourseStatus;
}

export type BatchStatus = "Active" | "Upcoming" | "Completed";

export interface Batch {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  timing: string;
  days: string;
  room: string;
  capacity: number;
  studentCount: number;
  startDate: string;
  status: BatchStatus;
}

export type AttendanceStatus = "Present" | "Absent" | "Late";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  batchId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
}

export type FeeStatus = "Paid" | "Partial" | "Pending" | "Overdue";

export interface PaymentTransaction {
  id: string;
  feeRecordId: string;
  amount: number;
  paidOn: string;
  method: "UPI" | "Bank Transfer" | "Card" | "Cash";
  referenceNo: string;
}

export interface FeeRecord {
  id: string;
  invoiceNumber: string;
  studentId: string;
  courseId: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: FeeStatus;
  payments: PaymentTransaction[];
}

export type NoticeAudience = "All" | "Students" | "Teachers";
export type NoticePriority = "Normal" | "Important" | "Urgent";
export type NoticePublishStatus = "Published" | "Draft";

export interface Notice {
  id: string;
  title: string;
  content: string;
  audience: NoticeAudience;
  priority: NoticePriority;
  publishStatus: NoticePublishStatus;
  createdBy: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: "enrollment" | "payment" | "attendance" | "notice" | "batch";
}

export interface EnrollmentChartPoint {
  month: string;
  students: number;
  target: number;
}

export interface AttendanceChartPoint {
  day: string;
  presentRate: number;
  absentRate: number;
}
