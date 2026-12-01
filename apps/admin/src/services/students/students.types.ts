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
