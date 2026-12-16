"use server";

import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const studentFields = "id, full_name, email, phone, admission_number";
const attendanceStatuses = ["present", "absent", "late"] as const;
const attendanceDateSchema = z
  .string()
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    "Enter a valid attendance date"
  );

const attendanceInputSchema = z
  .object({
    batchId: z.string().uuid(),
    attendanceDate: attendanceDateSchema,
    entries: z
      .array(
        z
          .object({
            studentId: z.string().uuid(),
            status: z.enum(attendanceStatuses),
          })
          .strict()
      )
      .min(1, "There are no enrolled students to save."),
  })
  .strict()
  .superRefine((value, context) => {
    const studentIds = value.entries.map((entry) => entry.studentId);
    if (new Set(studentIds).size !== studentIds.length) {
      context.addIssue({
        code: "custom",
        path: ["entries"],
        message: "A student can only be included once per attendance submission.",
      });
    }
  });

type AttendanceInput = z.infer<typeof attendanceInputSchema>;
export type AttendanceStatus = (typeof attendanceStatuses)[number];

export interface AttendanceStudentRecord {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  admissionNumber: string | null;
  status: AttendanceStatus | null;
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The attendance request could not be completed.";
}

function mapStudent(row: {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  admission_number: string | null;
}, status: AttendanceStatus | null): AttendanceStudentRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    admissionNumber: row.admission_number,
    status,
  };
}

function validateInput(input: unknown): ActionResult<AttendanceInput> {
  const result = attendanceInputSchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message ?? "Invalid attendance details.",
    };
  }
  return { ok: true, data: result.data };
}

export async function listAttendanceForBatch(
  batchId: string,
  attendanceDate: string
): Promise<ActionResult<AttendanceStudentRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedBatchId = z.string().uuid().safeParse(batchId);
    const validatedDate = attendanceDateSchema.safeParse(attendanceDate);
    if (!validatedBatchId.success) return { ok: false, error: "Invalid batch identifier." };
    if (!validatedDate.success) return { ok: false, error: validatedDate.error.issues[0].message };

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", validatedBatchId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (batchError) return { ok: false, error: batchError.message };
    if (!batch) return { ok: false, error: "Batch not found or not accessible." };

    const { data: enrollments, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("student_id")
      .eq("batch_id", validatedBatchId.data);
    if (enrollmentError) return { ok: false, error: enrollmentError.message };

    const studentIds = (enrollments ?? []).map((enrollment) => enrollment.student_id);
    if (!studentIds.length) return { ok: true, data: [] };

    const [{ data: students, error: studentError }, { data: attendance, error: attendanceError }] =
      await Promise.all([
        supabase
          .from("students")
          .select(studentFields)
          .eq("institute_id", instituteId)
          .in("id", studentIds)
          .order("full_name", { ascending: true }),
        supabase
          .from("attendance")
          .select("student_id, status")
          .eq("batch_id", validatedBatchId.data)
          .eq("attendance_date", validatedDate.data),
      ]);

    if (studentError) return { ok: false, error: studentError.message };
    if (attendanceError) return { ok: false, error: attendanceError.message };

    const statuses = new Map<string, AttendanceStatus>();
    for (const row of attendance ?? []) {
      const parsedStatus = z.enum(attendanceStatuses).safeParse(row.status);
      if (!parsedStatus.success) {
        return { ok: false, error: "The database returned an unsupported attendance status." };
      }
      statuses.set(row.student_id, parsedStatus.data);
    }

    return {
      ok: true,
      data: (students ?? []).map((student) =>
        mapStudent(student, statuses.get(student.id) ?? null)
      ),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function saveBatchAttendance(input: unknown): Promise<ActionResult<number>> {
  try {
    const { instituteId } = await getAdminContext();
    const validated = validateInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", validated.data.batchId)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (batchError) return { ok: false, error: batchError.message };
    if (!batch) return { ok: false, error: "Batch not found or not accessible." };

    const studentIds = validated.data.entries.map((entry) => entry.studentId);
    const [{ data: enrollments, error: enrollmentError }, { data: students, error: studentError }] =
      await Promise.all([
        supabase
          .from("enrollments")
          .select("student_id")
          .eq("batch_id", validated.data.batchId)
          .in("student_id", studentIds),
        supabase
          .from("students")
          .select("id")
          .eq("institute_id", instituteId)
          .in("id", studentIds),
      ]);

    if (enrollmentError) return { ok: false, error: enrollmentError.message };
    if (studentError) return { ok: false, error: studentError.message };

    const enrolledIds = new Set((enrollments ?? []).map((enrollment) => enrollment.student_id));
    const instituteStudentIds = new Set((students ?? []).map((student) => student.id));
    if (
      studentIds.some(
        (studentId) => !enrolledIds.has(studentId) || !instituteStudentIds.has(studentId)
      )
    ) {
      return {
        ok: false,
        error: "Every attendance entry must be an enrolled student from this institute.",
      };
    }

    const { error } = await supabase.from("attendance").upsert(
      validated.data.entries.map((entry) => ({
        student_id: entry.studentId,
        batch_id: validated.data.batchId,
        attendance_date: validated.data.attendanceDate,
        status: entry.status,
      })),
      { onConflict: "student_id,batch_id,attendance_date" }
    );

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: validated.data.entries.length };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
