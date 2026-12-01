import { HttpAdapter } from "@/lib/http/http-adapter";
import type { AddStaffResult, NewStaff, StaffMember } from "./staff.types";

const http = new HttpAdapter();

export class StaffService {
  async list() {
    const response = await http.get<ApiResponse<StaffMember[]>>("/staff");
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  /** Creates the account and emails a set-password link. */
  async add(staff: NewStaff) {
    const response = await http.post<ApiResponse<AddStaffResult>>("/staff", {
      firstName: staff.firstName.trim(),
      lastName: staff.lastName.trim(),
      email: staff.email.trim(),
      role: staff.role,
      courseIds: staff.role === "TUTOR" ? staff.courseIds : [],
    });
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  /** Replaces a tutor's courses with exactly these. */
  async assignCourses({ id, courseIds }: { id: string; courseIds: string[] }) {
    const response = await http.put<ApiResponse<StaffMember>>(
      `/staff/${encodeURIComponent(id)}/courses`,
      { courseIds },
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }
}

export const staffService = new StaffService();
