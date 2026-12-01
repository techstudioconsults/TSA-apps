export type AssignmentKind = "assignment" | "quiz";

export interface QuizQuestion {
  id?: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface Assignment {
  id: string;
  kind: AssignmentKind;
  title: string;
  instructions: string;
  course: { id: string; title: string };
  week: { id: string; number: number; title: string } | null;
  // Lagos (WAT) wall-clock
  dueDate: string | null;
  dueTime: string | null;
  dueAt: string | null;
  maxMarks: number;
  passMark: number;
  acceptsLink: boolean;
  acceptsText: boolean;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  createdBy: string | null;
  questionCount: number;
  counts: {
    students: number;
    handedIn: number;
    toMark: number;
    marked: number;
  };
}

export interface AssignmentDetail extends Assignment {
  questions: QuizQuestion[];
}

export interface AssignmentForm {
  courseId: string;
  kind: AssignmentKind;
  title: string;
  instructions: string;
  sectionId: string | null;
  dueDate: string | null;
  dueTime: string | null;
  maxMarks: number;
  passMark: number;
  acceptsLink: boolean;
  acceptsText: boolean;
  questions: QuizQuestion[];
}

export interface QueueItem {
  id: string;
  submittedAt: string;
  late: boolean;
  assignmentId: string;
  assignmentTitle: string;
  kind: AssignmentKind;
  maxMarks: number;
  passMark: number;
  courseId: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
}

export interface SubmissionDetail {
  id: string;
  status: "submitted" | "resubmit" | "marked";
  link: string | null;
  text: string | null;
  note: string | null;
  answers: (number | null)[] | null;
  submittedAt: string;
  late: boolean;
  mark: number | null;
  feedback: string | null;
  markedAt: string | null;
  markedBy: string | null;
  student: { id: string; name: string; email: string; whatsAppNumber: string };
  assignment: AssignmentDetail;
}

export interface StudentWorkRow {
  id: string;
  kind: AssignmentKind;
  title: string;
  maxMarks: number;
  passMark: number;
  dueDate: string | null;
  dueTime: string | null;
  courseTitle: string;
  week: number | null;
  submissionId: string | null;
  status: "not_started" | "draft" | "submitted" | "resubmit" | "marked";
  submittedAt: string | null;
  late: boolean | null;
  mark: number | null;
}

export interface CertificateRuleRow {
  course: { id: string; title: string };
  rule: { requireAllLectures: boolean; requireAllWork: boolean; text: string };
  issued: number;
}
