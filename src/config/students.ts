/**
 * The class roster.
 *
 * Source of truth for the course's student names and API URLs. These entries
 * take precedence over older registrations in the database. The pull creates
 * the database rows needed to store status, snapshots and results automatically.
 */

export interface StudentConfig {
  id: string;
  name: string;
  handle: string;
  kind?: "student" | "influencer";
  api: {
    baseUrl: string;
    predictions: string;
    health?: string;
    /**
     * Name of the environment variable holding this student's bearer token.
     * The value is read server-side only and is never serialised to the client.
     */
    apiKeyEnvVar?: string;
  };
  enabled: boolean;
}

/**
 * Real endpoints for the live course. In MOCK_MODE this list is ignored and the
 * sixteen generated students are used instead, so the app runs before a single
 * student has deployed anything.
 */
export const STUDENTS: StudentConfig[] = [
  {
    id: "oliver-palma-jumbo",
    name: "Oliver Palma Jumbo",
    handle: "oliver-palma-jumbo",
    api: {
      baseUrl: "https://lasalle-investing-oliver.onrender.com",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
  {
    id: "pedro-mazzoleni",
    name: "Pedro Mazzoleni",
    handle: "pedro-mazzoleni",
    api: {
      baseUrl: "https://lasalle-investing-starter-4clf.onrender.com",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
  {
    id: "pol-garcia",
    name: "Pol Garcia",
    handle: "pol-garcia",
    api: {
      baseUrl: "https://lasalle-investing-starter-s7gs.onrender.com",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
  {
    id: "mike-robert-guachamin-cardenas",
    name: "Mike Robert Guachamin Cardenas",
    handle: "mike-robert-guachamin-cardenas",
    api: {
      baseUrl: "https://lasalle-investing-starter-n2wb.onrender.com",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
  {
    id: "tania-maseda",
    name: "Tania Maseda",
    handle: "tania-maseda",
    api: {
      baseUrl: "https://lasalle-investing-starter.onrender.com",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
  {
    id: "oscar-mir-sala",
    name: "Òscar Mir Sala",
    handle: "oscar-mir-sala",
    api: {
      baseUrl: "https://lasalle-ra1-api-578339148607.europe-west1.run.app",
      predictions: "/api/predictions",
    },
    enabled: true,
  },
  {
    id: "umbert-anfruns",
    name: "Umbert Anfruns",
    handle: "umbert-anfruns",
    api: {
      baseUrl: "https://lasalle-investing-starter.vercel.app",
      predictions: "/api/predictions",
    },
    enabled: true,
  },
  {
    id: "eric-bellet",
    name: "Eric Bellet",
    handle: "eric-bellet",
    api: {
      baseUrl: "https://eric-bellet-predictions.vercel.app",
      predictions: "/api/predictions",
      health: "/api/health",
    },
    enabled: true,
  },
];

export function studentConfig(id: string): StudentConfig | undefined {
  return STUDENTS.find((student) => student.id === id);
}

export function predictionsUrl(student: StudentConfig): string {
  return new URL(student.api.predictions, student.api.baseUrl).toString();
}

export function healthUrl(student: StudentConfig): string | null {
  if (!student.api.health) return null;
  return new URL(student.api.health, student.api.baseUrl).toString();
}
