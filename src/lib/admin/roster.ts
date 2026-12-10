import "server-only";

import { eq } from "drizzle-orm";

import { INFLUENCERS, isInfluencer } from "@/config/influencers";
import { STUDENTS, studentConfig, type StudentConfig } from "@/config/students";
import { db, schema } from "@/db";
import { parsePredictionsUrl, RosterError } from "@/lib/admin/endpoint-url";
import { env } from "@/lib/env";

export { parsePredictionsUrl, RosterError } from "@/lib/admin/endpoint-url";

export interface UpsertStudentInput {
  id: string;
  name: string;
  handle: string;
  url: string;
  enabled?: boolean;
  apiKeyEnvVar?: string | null;
  kind?: "student" | "influencer";
}

function toConfig(
  student: typeof schema.students.$inferSelect,
  integration: typeof schema.studentIntegrations.$inferSelect,
): StudentConfig {
  return {
    id: student.id,
    name: student.name,
    handle: student.handle,
    kind: student.kind === "influencer" ? "influencer" : "student",
    api: {
      baseUrl: integration.baseUrl,
      predictions: integration.predictionsEndpoint,
      health: integration.healthEndpoint ?? undefined,
      apiKeyEnvVar: integration.apiKeyEnvVar ?? undefined,
    },
    enabled: integration.enabled,
  };
}

function mergeInfluencers(roster: StudentConfig[]): StudentConfig[] {
  const ids = new Set(roster.map((person) => person.id));
  const names = new Set(roster.map((person) => person.name.toLowerCase()));
  const extra = INFLUENCERS.filter(
    (person) => !ids.has(person.id) && !names.has(person.name.toLowerCase()),
  );
  return [...roster, ...extra];
}

export async function loadRoster(options?: { enabledOnly?: boolean }): Promise<StudentConfig[]> {
  if (!env.databaseUrl) {
    const fallback = mergeInfluencers(STUDENTS);
    return options?.enabledOnly === false ? fallback : fallback.filter((student) => student.enabled);
  }

  const client = db();
  const rows = await client
    .select({
      student: schema.students,
      integration: schema.studentIntegrations,
    })
    .from(schema.students)
    .innerJoin(
      schema.studentIntegrations,
      eq(schema.students.id, schema.studentIntegrations.studentId),
    );

  // Keep legacy participants and their history, but always use the names, URLs
  // and enabled flags declared in the repository for configured students.
  const configuredIds = new Set(STUDENTS.map((student) => student.id));
  const legacy = rows
    .filter((row) => !configuredIds.has(row.student.id))
    .map((row) => toConfig(row.student, row.integration));
  const mapped = mergeInfluencers([...STUDENTS, ...legacy]);
  return options?.enabledOnly === false ? mapped : mapped.filter((student) => student.enabled);
}

export async function findStudent(id: string): Promise<StudentConfig | undefined> {
  const configured = studentConfig(id);
  if (configured) return configured;

  if (!env.databaseUrl) {
    return mergeInfluencers(STUDENTS).find((student) => student.id === id);
  }

  const client = db();
  const rows = await client
    .select({
      student: schema.students,
      integration: schema.studentIntegrations,
    })
    .from(schema.students)
    .innerJoin(
      schema.studentIntegrations,
      eq(schema.students.id, schema.studentIntegrations.studentId),
    )
    .where(eq(schema.students.id, id));

  if (rows[0]) return toConfig(rows[0].student, rows[0].integration);
  return mergeInfluencers(STUDENTS).find((student) => student.id === id);
}

export function slugFromStudentName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "student";
}

export async function upsertStudentEndpoint(input: UpsertStudentInput): Promise<StudentConfig> {
  const name = input.name.trim();
  if (!name) throw new RosterError("Student name is required.");

  const handle = (input.handle.trim() || slugFromStudentName(name)).replace(/^@/, "");
  const id = input.id.trim() || slugFromStudentName(name);
  if (!handle) throw new RosterError("Student handle is required.");

  const { baseUrl, predictions } = parsePredictionsUrl(input.url);
  const enabled = input.enabled ?? true;
  const kind = input.kind ?? (isInfluencer({ id }) ? "influencer" : "student");
  const client = db();

  await client
    .insert(schema.students)
    .values({
      id,
      name,
      handle,
      avatarSeed: handle,
      kind,
    })
    .onConflictDoUpdate({
      target: schema.students.id,
      set: { name, handle, avatarSeed: handle, kind },
    });

  await client
    .insert(schema.studentIntegrations)
    .values({
      studentId: id,
      baseUrl,
      predictionsEndpoint: predictions,
      enabled,
      apiKeyEnvVar: input.apiKeyEnvVar ?? null,
      lastStatus: "unknown",
    })
    .onConflictDoUpdate({
      target: schema.studentIntegrations.studentId,
      set: {
        baseUrl,
        predictionsEndpoint: predictions,
        enabled,
        apiKeyEnvVar: input.apiKeyEnvVar ?? null,
      },
    });

  return {
    id,
    name,
    handle,
    kind,
    api: { baseUrl, predictions, apiKeyEnvVar: input.apiKeyEnvVar ?? undefined },
    enabled,
  };
}
