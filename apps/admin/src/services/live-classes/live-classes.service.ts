import { HttpAdapter } from "@/lib/http/http-adapter";
import type {
  CohortOption,
  LiveClass,
  LiveClassChanges,
  LiveClassWeek,
  NewLiveClass,
} from "./live-classes.types";

const http = new HttpAdapter();

/** The live class timetable. Admins see and change everything; tutors see theirs and edit topic and venue. */
export class LiveClassesService {
  async list({ from, to }: { from?: string; to?: string }) {
    const query: QueryParameters = {};
    if (from) query.from = from;
    if (to) query.to = to;
    const response = await http.get<ApiResponse<LiveClassWeek>>(
      "/live-classes",
      query,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async create(payload: NewLiveClass) {
    const response = await http.post<
      ApiResponse<{ created: number; classes: LiveClass[] }>
    >("/live-classes", {
      ...payload,
      topic: payload.topic.trim(),
      venue: payload.venue.trim() || null,
    });
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async update({ id, changes }: { id: string; changes: LiveClassChanges }) {
    const response = await http.patch<ApiResponse<LiveClass>>(
      `/live-classes/${encodeURIComponent(id)}`,
      changes,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async remove({ id, following }: { id: string; following: boolean }) {
    const response = await http.delete<ApiResponse<{ deleted: number }>>(
      `/live-classes/${encodeURIComponent(id)}${following ? "?following=true" : ""}`,
    );
    if (!response) throw new Error("No response from the server");
    return response.data.data;
  }

  async cohorts() {
    const response = await http.get<ApiResponse<{ items: CohortOption[] }>>(
      "/cohorts",
      { page: 1, limit: 100 },
    );
    if (!response) throw new Error("No response from the server");
    return [...response.data.data.items].sort((a, b) =>
      a.title.localeCompare(b.title),
    );
  }
}

export const liveClassesService = new LiveClassesService();
