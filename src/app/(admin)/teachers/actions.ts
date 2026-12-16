"use server";

import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const teacherFields = "id, full_name, email, phone, specialization, created_at";

const teacherInputSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z
      .string()
      .trim()
      .max(254)
      .refine(
        (value) => !value || z.string().email().safeParse(value).success,
        "Enter a valid email address"
      ),
    phone: z
      .string()
      .trim()
      .max(24)
      .refine(
        (value) => !value || (value.length >= 8 && /^[+()\d.\-\s]+$/.test(value)),
        "Enter a valid phone number"
      ),
    specialization: z.string().trim().max(100),
  })
  .strict();

type TeacherInput = z.infer<typeof teacherInputSchema>;

export interface TeacherRecord {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  specialization: string | null;
  createdAt: string | null;
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The teacher request could not be completed.";
}

function mapTeacher(row: {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  specialization: string | null;
  created_at: string | null;
}): TeacherRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    specialization: row.specialization,
    createdAt: row.created_at,
  };
}

function validateTeacherInput(input: unknown): ActionResult<TeacherInput> {
  const result = teacherInputSchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message ?? "Invalid teacher details.",
    };
  }

  return {
    ok: true,
    data: {
      ...result.data,
      email: result.data.email.toLowerCase(),
    },
  };
}

function toDatabaseFields(input: TeacherInput) {
  return {
    full_name: input.fullName,
    email: input.email || null,
    phone: input.phone || null,
    specialization: input.specialization || null,
  };
}

export async function listTeachers(): Promise<ActionResult<TeacherRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("teachers")
      .select(teacherFields)
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []).map(mapTeacher) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createTeacher(input: unknown): Promise<ActionResult<TeacherRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validated = validateTeacherInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("teachers")
      .insert({
        institute_id: instituteId,
        ...toDatabaseFields(validated.data),
      })
      .select(teacherFields)
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: mapTeacher(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function updateTeacher(
  id: string,
  input: unknown
): Promise<ActionResult<TeacherRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedId = z.string().uuid().safeParse(id);
    if (!validatedId.success) return { ok: false, error: "Invalid teacher identifier." };

    const validated = validateTeacherInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("teachers")
      .update(toDatabaseFields(validated.data))
      .eq("id", validatedId.data)
      .eq("institute_id", instituteId)
      .select(teacherFields)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Teacher not found or not accessible." };
    return { ok: true, data: mapTeacher(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
