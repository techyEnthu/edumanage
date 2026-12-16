"use server";

import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const batchFields = "id, course_id, teacher_id, name, start_date, end_date, created_at";
const studentFields = "id, full_name, email, phone, admission_number";

const isoDateSchema = z
  .string()
  .refine(
    (value) =>
      value === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value),
    "Enter a valid date"
  );

const optionalUuidSchema = z.union([z.literal(""), z.string().uuid()]).transform((value) =>
  value === "" ? null : value
);

const batchInputSchema = z
  .object({
    name: z.string().trim().min(2, "Batch name must be at least 2 characters").max(200),
    courseId: optionalUuidSchema,
    teacherId: optionalUuidSchema,
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .strict()
  .superRefine((value, context) => {
    if (value.startDate && value.endDate && value.endDate < value.startDate) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }
  });

type BatchInput = z.infer<typeof batchInputSchema>;

export interface BatchRecord {
  id: string;
  courseId: string | null;
  teacherId: string | null;
  name: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
  studentCount: number;
}

export interface BatchStudentRecord {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  admissionNumber: string | null;
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The batch request could not be completed.";
}

function mapBatch(row: {
  id: string;
  course_id: string | null;
  teacher_id: string | null;
  name: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
}, studentCount = 0): BatchRecord {
  return {
    id: row.id,
    courseId: row.course_id,
    teacherId: row.teacher_id,
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    studentCount,
  };
}

function mapStudent(row: {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  admission_number: string | null;
}): BatchStudentRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    admissionNumber: row.admission_number,
  };
}

function validateBatchInput(input: unknown): ActionResult<BatchInput> {
  const result = batchInputSchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message ?? "Invalid batch details.",
    };
  }
  return { ok: true, data: result.data };
}

function toDatabaseFields(input: BatchInput) {
  return {
    name: input.name,
    course_id: input.courseId,
    teacher_id: input.teacherId,
    start_date: input.startDate || null,
    end_date: input.endDate || null,
  };
}

async function verifyRelations(
  input: BatchInput,
  instituteId: string
): Promise<string | null> {
  const supabase = await createClient();

  if (input.courseId) {
    const { data, error } = await supabase
      .from("courses")
      .select("id")
      .eq("id", input.courseId)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (error) return `Unable to verify selected course: ${error.message}`;
    if (!data) return "The selected course is not available in this institute.";
  }

  if (input.teacherId) {
    const { data, error } = await supabase
      .from("teachers")
      .select("id")
      .eq("id", input.teacherId)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (error) return `Unable to verify selected teacher: ${error.message}`;
    if (!data) return "The selected teacher is not available in this institute.";
  }

  return null;
}

export async function listBatches(): Promise<ActionResult<BatchRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("batches")
      .select(batchFields)
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    if (!data?.length) return { ok: true, data: [] };

    const countResults = await Promise.all(
      data.map((batch) =>
        supabase
          .from("enrollments")
          .select("id", { count: "exact", head: true })
          .eq("batch_id", batch.id)
      )
    );
    const countError = countResults.find((result) => result.error);
    if (countError?.error) return { ok: false, error: countError.error.message };

    return {
      ok: true,
      data: data.map((batch, index) => mapBatch(batch, countResults[index].count ?? 0)),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createBatch(input: unknown): Promise<ActionResult<BatchRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validated = validateBatchInput(input);
    if (!validated.ok) return validated;

    const relationError = await verifyRelations(validated.data, instituteId);
    if (relationError) return { ok: false, error: relationError };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("batches")
      .insert({
        institute_id: instituteId,
        ...toDatabaseFields(validated.data),
      })
      .select(batchFields)
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: mapBatch(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function updateBatch(
  id: string,
  input: unknown
): Promise<ActionResult<BatchRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedId = z.string().uuid().safeParse(id);
    if (!validatedId.success) return { ok: false, error: "Invalid batch identifier." };

    const validated = validateBatchInput(input);
    if (!validated.ok) return validated;

    const relationError = await verifyRelations(validated.data, instituteId);
    if (relationError) return { ok: false, error: relationError };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("batches")
      .update(toDatabaseFields(validated.data))
      .eq("id", validatedId.data)
      .eq("institute_id", instituteId)
      .select(batchFields)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Batch not found or not accessible." };
    return { ok: true, data: mapBatch(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function listBatchStudents(
  batchId: string
): Promise<ActionResult<BatchStudentRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedId = z.string().uuid().safeParse(batchId);
    if (!validatedId.success) return { ok: false, error: "Invalid batch identifier." };

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", validatedId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (batchError) return { ok: false, error: batchError.message };
    if (!batch) return { ok: false, error: "Batch not found or not accessible." };

    const { data: enrollments, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("student_id")
      .eq("batch_id", validatedId.data);
    if (enrollmentError) return { ok: false, error: enrollmentError.message };

    const studentIds = (enrollments ?? []).map((enrollment) => enrollment.student_id);
    if (!studentIds.length) return { ok: true, data: [] };

    const { data: students, error: studentError } = await supabase
      .from("students")
      .select(studentFields)
      .eq("institute_id", instituteId)
      .in("id", studentIds)
      .order("full_name", { ascending: true });
    if (studentError) return { ok: false, error: studentError.message };

    return { ok: true, data: (students ?? []).map(mapStudent) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function enrollStudent(
  batchId: string,
  studentId: string
): Promise<ActionResult<null>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedBatchId = z.string().uuid().safeParse(batchId);
    const validatedStudentId = z.string().uuid().safeParse(studentId);
    if (!validatedBatchId.success || !validatedStudentId.success) {
      return { ok: false, error: "Invalid student or batch identifier." };
    }

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", validatedBatchId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (batchError) return { ok: false, error: batchError.message };
    if (!batch) return { ok: false, error: "Batch not found or not accessible." };

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id")
      .eq("id", validatedStudentId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (studentError) return { ok: false, error: studentError.message };
    if (!student) return { ok: false, error: "Student not found or not accessible." };

    const { error } = await supabase.from("enrollments").insert({
      student_id: validatedStudentId.data,
      batch_id: validatedBatchId.data,
    });
    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: "This student is already enrolled in the selected batch." };
      }
      return { ok: false, error: error.message };
    }

    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function removeStudentEnrollment(
  batchId: string,
  studentId: string
): Promise<ActionResult<null>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedBatchId = z.string().uuid().safeParse(batchId);
    const validatedStudentId = z.string().uuid().safeParse(studentId);
    if (!validatedBatchId.success || !validatedStudentId.success) {
      return { ok: false, error: "Invalid student or batch identifier." };
    }

    const supabase = await createClient();
    const { data: batch, error: batchError } = await supabase
      .from("batches")
      .select("id")
      .eq("id", validatedBatchId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (batchError) return { ok: false, error: batchError.message };
    if (!batch) return { ok: false, error: "Batch not found or not accessible." };

    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id")
      .eq("id", validatedStudentId.data)
      .eq("institute_id", instituteId)
      .maybeSingle();
    if (studentError) return { ok: false, error: studentError.message };
    if (!student) return { ok: false, error: "Student not found or not accessible." };

    const { data, error } = await supabase
      .from("enrollments")
      .delete()
      .eq("batch_id", validatedBatchId.data)
      .eq("student_id", validatedStudentId.data)
      .select("id")
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Enrollment not found or not accessible." };
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
