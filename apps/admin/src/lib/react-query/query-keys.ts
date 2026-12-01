export const queryKeys = {
  auth: {
    login: () => ["auth", "login"] as const,
    currentUser: () => ["auth", "currentUser"] as const,
  },
  dashboard: {
    activities: (filters: Filters) =>
      ["dashboard", "activities", filters] as const,
    stats: () => ["dashboard", "stats"] as const,
  },

  courses: {
    all: ["courses"] as const,
    lists: () => [...queryKeys.courses.all, "list"] as const,
    list: (filters: Filters) =>
      [...queryKeys.courses.lists(), filters] as const,
    details: () => [`courses`, "detail"] as const,
    detail: (id: string) => [...queryKeys.courses.details(), id] as const,
    total: () => [...queryKeys.courses.all, "total"] as const,
  },

  classes: {
    all: ["classes"] as const,
    lists: () => [...queryKeys.classes.all, "list"] as const,
    list: (filters: Filters) =>
      [...queryKeys.classes.lists(), filters] as const,
    details: () => ["classes", "detail"] as const,
    detail: (id: string) => [...queryKeys.classes.details(), id] as const,
    total: () => [...queryKeys.classes.all, "total"] as const,
  },

  sheets: {
    all: ["sheets"] as const,
    lists: () => [...queryKeys.sheets.all, "list"] as const,
    list: (filters: Filters) => [...queryKeys.sheets.lists(), filters] as const,
    details: () => ["sheets", "detail"] as const,
    detail: (id: string) => [...queryKeys.sheets.details(), id] as const,
    total: () => [...queryKeys.sheets.all, "total"] as const,
  },

  marketingCycles: {
    all: ["marketing-cycles"] as const,
    lists: () => [...queryKeys.marketingCycles.all, "list"] as const,
    list: (filters: Filters) =>
      [...queryKeys.marketingCycles.lists(), filters] as const,
    details: () => ["marketing-cycles", "detail"] as const,
    detail: (id: string) =>
      [...queryKeys.marketingCycles.details(), id] as const,
  },

  learning: {
    all: ["learning"] as const,
    summary: () => ["learning", "summary"] as const,
    curriculum: (courseId: string) =>
      ["learning", "curriculum", courseId] as const,
    lecture: (id: string) => ["learning", "lecture", id] as const,
    enrolments: (courseId: string, page: number) =>
      ["learning", "enrolments", courseId, page] as const,
    courseOptions: () => ["learning", "course-options"] as const,
    cohortOptions: (courseId: string) =>
      ["learning", "cohort-options", courseId] as const,
  },

  students: {
    all: ["students"] as const,
    list: (filters: object) => ["students", "list", filters] as const,
    cohorts: (courseId: string) => ["students", "cohorts", courseId] as const,
    dashboard: (filters: object) => ["students", "dashboard", filters] as const,
    detail: (id: string) => ["students", "detail", id] as const,
    today: ["students", "today"] as const,
  },

  assignments: {
    all: ["assignments"] as const,
    list: (courseId: string) => ["assignments", "list", courseId] as const,
    one: (id: string) => ["assignments", "one", id] as const,
    queue: ["assignments", "queue"] as const,
    submission: (id: string) => ["assignments", "submission", id] as const,
    studentWork: (id: string) => ["assignments", "student-work", id] as const,
    rules: ["assignments", "rules"] as const,
  },

  liveClasses: {
    all: ["live-classes"] as const,
    range: (range: object) => ["live-classes", "range", range] as const,
    cohorts: ["live-classes", "cohorts"] as const,
  },

  staff: {
    all: ["staff"] as const,
    list: ["staff", "list"] as const,
  },

  // A tutor's own Today and students
  teaching: {
    all: ["teaching"] as const,
    today: ["teaching", "today"] as const,
    students: (filters: object) => ["teaching", "students", filters] as const,
    student: (id: string) => ["teaching", "student", id] as const,
  },

  // Add other domains as needed
};
