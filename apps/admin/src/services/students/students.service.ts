import { HttpAdapter } from "@/lib/http/http-adapter";
import type {
  CohortWithFee,
  DashboardStudentFilters,
  DashboardStudentList,
  NewPayment,
  NewStudent,
  StudentDetail,
  StudentFilters,
  StudentList,
  StudentRow,
  TodaySummary,
} from "./students.types";

const http = new HttpAdapter();

export const STUDENTS_PAGE_SIZE = 25;

export class StudentsService {
  async getStudents({ courseId, cohortId, search, page }: StudentFilters) {
    const query: QueryParameters = { page, limit: STUDENTS_PAGE_SIZE };
    if (cohortId) query.cohortId = cohortId;
    else if (courseId) query.courseId = courseId;
    if (search?.trim()) query.search = search.trim();
    const response = await http.get<ApiResponse<StudentList>>(
      "/students",
      query,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  /** Registers a paid student: they get course access and a set-password email. */
  async createStudent({ photo, ...fields }: NewStudent) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      form.append(key, String(value));
    }
    if (photo) form.append("photos", photo);
    // Not JSON: the browser sets the multipart boundary itself
    const response = await http.post<ApiResponse<StudentRow>>(
      "/students",
      form,
      { "Content-Type": "multipart/form-data" },
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async sendPasswordLink(userId: string) {
    const response = await http.post<
      ApiResponse<{ sent: true; expiresAt: string }>
    >(`/users/${encodeURIComponent(userId)}/password-link`, {});
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async getCohorts(courseId: string) {
    const response = await http.get<PaginatedApiResponse<CohortWithFee>>(
      "/cohorts",
      { courseId, page: 1, limit: 100 },
    );
    return response?.data.data.items ?? [];
  }

  /** Students with status, payment and progress, filtered on the server. */
  async listStudents(filters: DashboardStudentFilters) {
    const query: QueryParameters = {
      page: filters.page,
      limit: filters.limit ?? STUDENTS_PAGE_SIZE,
      sort: filters.sort ?? "newest",
    };
    if (filters.q?.trim()) query.q = filters.q.trim();
    if (filters.cohortId) query.cohortId = filters.cohortId;
    else if (filters.courseId) query.courseId = filters.courseId;
    if (filters.status) query.status = filters.status;
    if (filters.payment) query.payment = filters.payment;
    const response = await http.get<ApiResponse<DashboardStudentList>>(
      "/dashboard/students",
      query,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async getStudent(id: string) {
    const response = await http.get<ApiResponse<StudentDetail>>(
      `/dashboard/students/${encodeURIComponent(id)}`,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async getToday() {
    const response =
      await http.get<ApiResponse<TodaySummary>>("/dashboard/today");
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  /** Records a payment against the student's cohort fee (no receipt needed). */
  async recordPayment(payment: NewPayment) {
    const response = await http.post<ApiResponse<{ id: string }>>("/payments", {
      ...payment,
      comments: payment.comments?.trim() || undefined,
    });
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }
}

export const studentsService = new StudentsService();
