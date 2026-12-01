import { config } from "@/lib/config";
import { http, unwrap } from "@/lib/http/http";
import { tokenManager } from "@/lib/http/token-manager";
import type { Schedule } from "@/lib/schedule";
import type {
  CertificateStatus,
  VerifiedCertificate,
  WorkDetail,
  WorkItem,
} from "@/lib/work";

export interface WorkPayload {
  link?: string | null;
  text?: string | null;
  note?: string | null;
  answers?: (number | null)[];
}
import type {
  ContinueLearning,
  CourseOutline,
  LectureDetail,
  MyCourse,
  ProgressResult,
} from "./learn.types";

export const learnService = {
  myCourses: () => unwrap<MyCourse[]>(http.get("/learn/courses")),

  outline: (idOrSlug: string) =>
    unwrap<CourseOutline>(
      http.get(`/learn/courses/${encodeURIComponent(idOrSlug)}`),
    ),

  /** Sets the week to start at and marks every lecture before it as done. Returns the updated outline. */
  chooseStart: (idOrSlug: string, sectionId: string) =>
    unwrap<CourseOutline>(
      http.put(`/learn/courses/${encodeURIComponent(idOrSlug)}/start`, {
        sectionId,
      }),
    ),

  assignments: () => unwrap<WorkItem[]>(http.get("/learn/assignments")),

  assignment: (id: string) =>
    unwrap<WorkDetail>(
      http.get(`/learn/assignments/${encodeURIComponent(id)}`),
    ),

  saveWork: (id: string, body: WorkPayload) =>
    unwrap<WorkDetail>(
      http.put(`/learn/assignments/${encodeURIComponent(id)}/draft`, body),
    ),

  submitWork: (id: string, body: WorkPayload) =>
    unwrap<WorkDetail>(
      http.post(`/learn/assignments/${encodeURIComponent(id)}/submit`, body),
    ),

  certificates: () =>
    unwrap<CertificateStatus[]>(http.get("/learn/certificates")),

  verifyCertificate: (code: string) =>
    unwrap<VerifiedCertificate>(
      http.get(`/certificates/verify/${encodeURIComponent(code)}`),
    ),

  /** The student's live classes: four weeks back to six ahead. */
  schedule: () => unwrap<Schedule>(http.get("/learn/schedule")),

  continueLearning: () =>
    unwrap<ContinueLearning | null>(http.get("/learn/continue")),

  lecture: (id: string) =>
    unwrap<LectureDetail>(
      http.get(`/learn/lectures/${encodeURIComponent(id)}`),
    ),

  saveProgress: (id: string, positionSeconds: number, ended = false) =>
    unwrap<ProgressResult>(
      http.put(`/learn/lectures/${encodeURIComponent(id)}/progress`, {
        positionSeconds: Math.max(0, Math.floor(positionSeconds)),
        ended,
      }),
    ),

  /**
   * Last-chance save when the tab is hidden or closed. `keepalive` lets the
   * request finish after the page is gone (axios can't do that).
   */
  saveProgressOnLeave: (id: string, positionSeconds: number) => {
    const token = tokenManager.getAccessToken();
    if (!token) return;
    void fetch(
      `${config.apiUrl}/learn/lectures/${encodeURIComponent(id)}/progress`,
      {
        method: "PUT",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          positionSeconds: Math.max(0, Math.floor(positionSeconds)),
          ended: false,
        }),
      },
    ).catch(() => undefined);
  },

  complete: (id: string) =>
    unwrap<{ completed: true }>(
      http.post(`/learn/lectures/${encodeURIComponent(id)}/complete`),
    ),
};
