"use server";

import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const studentFields = "id, full_name, email, phone, admission_number, created_at";

const studentInputSchema = z
  .object({
    admissionNumber: z.string().trim().min(3).max(50),
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    phone: z
      .string()
      .trim()
      .min(8)
      .max(24)
      .regex(/^[+()\d.\-\s]+$/, "Enter a valid phone number"),
  })
  .strict();

type StudentInput = z.infer<typeof studentInputSchema>;

export interface StudentRecord {
  id: string;
  admissionNumber: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  createdAt: string | null;
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The student request could not be completed.";
}

function mapStudent(row: {
  id: string;
  admission_number: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string | null;
}): StudentRecord {
  return {
    id: row.id,
    admissionNumber: row.admission_number,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
  };
}

function validateStudentInput(input: unknown): ActionResult<StudentInput> {
  const result = studentInputSchema.safeParse(input);
  if (!result.success) {
    return { ok: false, error: result.error.issues[0]?.message ?? "Invalid student details." };
  }

  return {
    ok: true,
    data: {
      ...result.data,
      email: result.data.email.toLowerCase(),
    },
  };
}

export async function listStudents(): Promise<ActionResult<StudentRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .select(studentFields)
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []).map(mapStudent) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createStudent(input: unknown): Promise<ActionResult<StudentRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validated = validateStudentInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .insert({
        institute_id: instituteId,
        admission_number: validated.data.admissionNumber,
        full_name: validated.data.fullName,
        email: validated.data.email,
        phone: validated.data.phone,
      })
      .select(studentFields)
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: mapStudent(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function updateStudent(
  id: string,
  input: unknown
): Promise<ActionResult<StudentRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedId = z.string().uuid().safeParse(id);
    if (!validatedId.success) return { ok: false, error: "Invalid student identifier." };

    const validated = validateStudentInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("students")
      .update({
        admission_number: validated.data.admissionNumber,
        full_name: validated.data.fullName,
        email: validated.data.email,
        phone: validated.data.phone,
      })
      .eq("id", validatedId.data)
      .eq("institute_id", instituteId)
      .select(studentFields)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Student not found or not accessible." };
    return { ok: true, data: mapStudent(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
