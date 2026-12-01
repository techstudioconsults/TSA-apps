import { HttpAdapter } from "@/lib/http/http-adapter";
import type {
  Assignment,
  AssignmentDetail,
  AssignmentForm,
  CertificateRuleRow,
  QueueItem,
  StudentWorkRow,
  SubmissionDetail,
} from "./assignments.types";

const http = new HttpAdapter();

async function data<T>(
  request: Promise<{ data: ApiResponse<T> } | undefined>,
): Promise<T> {
  const response = await request;
  if (!response) throw new Error("No response from the server");
  return response.data.data;
}

/** The fields the API takes, tidied (quizzes send questions; assignments what they accept). */
function body(form: Partial<AssignmentForm>) {
  const quiz = form.kind === "quiz";
  return {
    title: form.title?.trim(),
    instructions: form.instructions?.trim() ?? "",
    sectionId: form.sectionId || null,
    dueDate: form.dueDate || null,
    dueTime: form.dueDate ? form.dueTime || null : null,
    passMark: form.passMark,
    ...(quiz
      ? {
          questions: form.questions?.map((q) => ({
            text: q.text.trim(),
            options: q.options.map((o) => o.trim()),
            correctIndex: q.correctIndex,
          })),
        }
      : {
          maxMarks: form.maxMarks,
          acceptsLink: form.acceptsLink,
          acceptsText: form.acceptsText,
        }),
  };
}

/** Setting work and marking it. Tutors only ever get their own courses back. */
export class AssignmentsService {
  list(courseId?: string) {
    return data<Assignment[]>(
      http.get("/assignments", courseId ? { courseId } : {}),
    );
  }

  one(id: string) {
    return data<AssignmentDetail>(
      http.get(`/assignments/${encodeURIComponent(id)}`),
    );
  }

  create({ form, publish }: { form: AssignmentForm; publish: boolean }) {
    return data<AssignmentDetail>(
      http.post("/assignments", {
        courseId: form.courseId,
        kind: form.kind,
        publish,
        ...body(form),
      }),
    );
  }

  /** `lockedQuestions`: a quiz someone has taken keeps its questions, so they aren't sent. */
  update({
    id,
    form,
    lockedQuestions = false,
  }: {
    id: string;
    form: AssignmentForm;
    lockedQuestions?: boolean;
  }) {
    const payload: Record<string, unknown> = body(form);
    if (lockedQuestions) delete payload.questions;
    return data<AssignmentDetail>(
      http.patch(`/assignments/${encodeURIComponent(id)}`, payload),
    );
  }

  publish({ id, published }: { id: string; published: boolean }) {
    return data<AssignmentDetail>(
      http.post(`/assignments/${encodeURIComponent(id)}/publish`, {
        published,
      }),
    );
  }

  remove(id: string) {
    return data<{ deleted: boolean }>(
      http.delete(`/assignments/${encodeURIComponent(id)}`),
    );
  }

  queue() {
    return data<QueueItem[]>(http.get("/marking"));
  }

  submission(id: string) {
    return data<SubmissionDetail>(
      http.get(`/submissions/${encodeURIComponent(id)}`),
    );
  }

  mark({ id, mark, feedback }: { id: string; mark: number; feedback: string }) {
    return data<SubmissionDetail>(
      http.post(`/submissions/${encodeURIComponent(id)}/mark`, {
        mark,
        feedback: feedback.trim(),
      }),
    );
  }

  askToResubmit({ id, feedback }: { id: string; feedback: string }) {
    return data<SubmissionDetail>(
      http.post(`/submissions/${encodeURIComponent(id)}/resubmit`, {
        feedback: feedback.trim(),
      }),
    );
  }

  studentWork(studentId: string) {
    return data<StudentWorkRow[]>(
      http.get(`/students/${encodeURIComponent(studentId)}/work`),
    );
  }

  rules() {
    return data<CertificateRuleRow[]>(http.get("/certificates/rules"));
  }

  setRule({
    courseId,
    requireAllLectures,
    requireAllWork,
  }: {
    courseId: string;
    requireAllLectures: boolean;
    requireAllWork: boolean;
  }) {
    return data<CertificateRuleRow>(
      http.put(`/certificates/rules/${encodeURIComponent(courseId)}`, {
        requireAllLectures,
        requireAllWork,
      }),
    );
  }
}

export const assignmentsService = new AssignmentsService();
