export const queryKeys = {
  me: ["me"] as const,
  courses: ["learn", "courses"] as const,
  outline: (idOrSlug: string) => ["learn", "outline", idOrSlug] as const,
  lecture: (id: string) => ["learn", "lecture", id] as const,
  continue: ["learn", "continue"] as const,
  schedule: ["learn", "schedule"] as const,
  work: ["learn", "work"] as const,
  workItem: (id: string) => ["learn", "work", id] as const,
  certificates: ["learn", "certificates"] as const,
  verify: (code: string) => ["verify", code] as const,
};
