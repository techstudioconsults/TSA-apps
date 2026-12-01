import { HttpAdapter } from "@/lib/http/http-adapter";
import type {
  CohortWithFee,
  NewStudent,
  StudentFilters,
  StudentList,
  StudentRow,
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
}

export const studentsService = new StudentsService();
