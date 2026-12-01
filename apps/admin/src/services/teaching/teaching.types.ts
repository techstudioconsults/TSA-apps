import type {
  DashboardStudent,
  DashboardStudentFilters,
  StudentEnrolment,
} from "@/services/students/students.types";

/** A student as a tutor sees them: no payment, no cohort fee. */
export type TutorStudent = Omit<DashboardStudent, "payment" | "cohort"> & {
  cohort: { id: string; title: string; type: string } | null;
};

export interface TutorStudentList {
  items: TutorStudent[];
  metadata: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface TutorStudentDetail extends TutorStudent {
  enrolments: StudentEnrolment[];
}

export type TutorStudentFilters = Omit<DashboardStudentFilters, "payment">;

export interface TutorToday {
  rules: { quietDays: number };
  courses: number;
  students: {
    withAccess: number;
    active: number;
    notSetUp: number;
    notStarted: number;
    goneQuiet: number;
    finished: number;
  };
}
