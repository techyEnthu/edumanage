"use server";

import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

const courseFields = "id, name, description, created_at";

const courseInputSchema = z
  .object({
    name: z.string().trim().min(2, "Course name must be at least 2 characters").max(200),
    description: z.string().trim().max(5000),
  })
  .strict();

type CourseInput = z.infer<typeof courseInputSchema>;

export interface CourseRecord {
  id: string;
  name: string;
  description: string | null;
  createdAt: string | null;
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The course request could not be completed.";
}

function mapCourse(row: {
  id: string;
  name: string;
  description: string | null;
  created_at: string | null;
}): CourseRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
  };
}

function validateInput(input: unknown): ActionResult<CourseInput> {
  const result = courseInputSchema.safeParse(input);
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message ?? "Invalid course details.",
    };
  }
  return { ok: true, data: result.data };
}

function toDatabaseFields(input: CourseInput) {
  return {
    name: input.name,
    description: input.description || null,
  };
}

export async function listCourses(): Promise<ActionResult<CourseRecord[]>> {
  try {
    const { instituteId } = await getAdminContext();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .select(courseFields)
      .eq("institute_id", instituteId)
      .order("created_at", { ascending: false });

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: (data ?? []).map(mapCourse) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createCourse(input: unknown): Promise<ActionResult<CourseRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validated = validateInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .insert({
        institute_id: instituteId,
        ...toDatabaseFields(validated.data),
      })
      .select(courseFields)
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: mapCourse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function updateCourse(
  id: string,
  input: unknown
): Promise<ActionResult<CourseRecord>> {
  try {
    const { instituteId } = await getAdminContext();
    const validatedId = z.string().uuid().safeParse(id);
    if (!validatedId.success) return { ok: false, error: "Invalid course identifier." };

    const validated = validateInput(input);
    if (!validated.ok) return validated;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("courses")
      .update(toDatabaseFields(validated.data))
      .eq("id", validatedId.data)
      .eq("institute_id", instituteId)
      .select(courseFields)
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: "Course not found or not accessible." };
    return { ok: true, data: mapCourse(data) };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
