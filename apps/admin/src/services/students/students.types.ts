export type PaymentMethod = "transfer" | "cash" | "pos";

/** One student as GET /students returns it. */
export interface StudentRow {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string | null;
    // True once the student has chosen their own password
    passwordSet?: boolean;
  };
  photo: string;
  populalyKnownAs: string;
  whatsAppNumber: string;
  cohort: {
    id: string;
    title: string;
    fee: number;
    type: string;
    endDate: string;
  };
  payment: {
    totalPaid: number;
    balance: number;
    hasCompletedPayment: boolean;
  };
  createdAt: string;
}

export interface StudentList {
  items: StudentRow[];
  metadata: {
    total: number;
    page: number;
    limit: number | string;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface StudentFilters {
  courseId?: string;
  cohortId?: string;
  search?: string;
  page: number;
}

export interface NewStudent {
  firstName: string;
  lastName: string;
  email: string;
  populalyKnownAs: string;
  whatsAppNumber: string;
  cohortId: string;
  nextOfKinName: string;
  nextOfKinContact: string;
  nextOfKinLocation: string;
  deposit: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  photo?: File | null;
}

export interface CohortWithFee {
  id: string;
  title: string;
  type: string;
  startDate: string;
  fee: number;
}

// ---------------------------------------------------------------------------
// Dashboard API (/dashboard/*): status, filters and one student's whole picture
// ---------------------------------------------------------------------------

export type StudentStatus =
  | "no_access"
  | "starts_later"
  | "access_ended"
  | "not_set_up"
  | "not_started"
  | "access_ending"
  | "finished"
  | "gone_quiet"
  | "active";

export type PaymentState = "no_fee" | "paid" | "owed";

export type StudentSort = "newest" | "last_active" | "name";

export interface DashboardStudentFilters {
  q?: string;
  courseId?: string;
  cohortId?: string;
  status?: StudentStatus | "";
  payment?: PaymentState | "";
  sort?: StudentSort;
  page: number;
  limit?: number;
}

export interface DashboardStudent {
  id: string;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    passwordSet: boolean;
  };
  whatsAppNumber: string;
  knownAs: string;
  cohort: { id: string; title: string; type: string; fee: number } | null;
  payment: { state: PaymentState; fee: number; paid: number; balance: number };
  access: {
    enrolmentId: string;
    course: { id: string; title: string; slug: string | null };
    source: "cohort" | "manual" | "import";
    startsAt: string;
    expiresAt: string | null;
  } | null;
  status: StudentStatus;
  lastActivityAt: string | null;
  progress?: {
    completedLectures: number;
    totalLectures: number;
    percent: number;
  };
}

export interface DashboardStudentList {
  items: DashboardStudent[];
  metadata: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface StudentPayment {
  id: string;
  amount: number;
  method: PaymentMethod;
  paymentDate: string | null;
  comments: string | null;
  createdAt: string;
  recordedBy: string | null;
}

export interface StudentEnrolment {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string | null;
  cohortId: string | null;
  source: "cohort" | "manual" | "import";
  status: "active" | "revoked";
  active: boolean;
  startsAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
  progress: {
    completedLectures: number;
    totalLectures: number;
    percent: number;
    lastActivityAt: string | null;
  };
  weeks: { id: string; title: string; done: number; total: number }[];
}

export interface StudentDetail extends DashboardStudent {
  nextOfKin: { name: string; phone: string; location: string };
  account: {
    passwordSet: boolean;
    passwordChangedAt: string | null;
    lastLinkSentAt: string | null;
    hasWorkingLink: boolean;
  };
  payments: StudentPayment[];
  enrolments: StudentEnrolment[];
}

export interface TodaySummary {
  rules: { quietDays: number; accessEndingDays: number };
  students: {
    total: number;
    withAccess: number;
    active: number;
    notSetUp: number;
    notStarted: number;
    finished: number;
    goneQuiet: number;
    accessEnding: number;
  };
  payments: { studentsOwing: number; amountOwed: number };
  importedInvites: {
    total: number;
    invited: number;
    passwordSet: number;
    watched: number;
  };
  videos: { failed: number; processing: number; ready: number };
}

export interface NewPayment {
  studentId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  comments?: string;
}
