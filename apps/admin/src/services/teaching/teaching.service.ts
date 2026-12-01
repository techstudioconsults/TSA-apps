import { HttpAdapter } from "@/lib/http/http-adapter";
import type {
  TutorStudentDetail,
  TutorStudentFilters,
  TutorStudentList,
  TutorToday,
} from "./teaching.types";

const http = new HttpAdapter();

/** A tutor's own Today, students and one student (the API limits all of it to their courses). */
export class TeachingService {
  async getToday() {
    const response = await http.get<ApiResponse<TutorToday>>(
      "/dashboard/my/today",
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async listStudents(filters: TutorStudentFilters) {
    const query: QueryParameters = {
      page: filters.page,
      limit: filters.limit ?? 25,
      sort: filters.sort ?? "newest",
    };
    if (filters.q?.trim()) query.q = filters.q.trim();
    if (filters.courseId) query.courseId = filters.courseId;
    if (filters.status) query.status = filters.status;
    const response = await http.get<ApiResponse<TutorStudentList>>(
      "/dashboard/my/students",
      query,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async getStudent(id: string) {
    const response = await http.get<ApiResponse<TutorStudentDetail>>(
      `/dashboard/my/students/${encodeURIComponent(id)}`,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }
}

export const teachingService = new TeachingService();
