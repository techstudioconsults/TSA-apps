export type LectureType = "video" | "text";
export type VideoStatus =
  | "none"
  | "uploading"
  | "processing"
  | "ready"
  | "failed";

export interface CourseRef {
  id: string;
  title: string;
  slug: string | null;
}

export type EnrolmentSource = "cohort" | "manual" | "import";

export interface MyCourse {
  enrolmentId: string;
  active: boolean;
  expiresAt: string | null;
  completedAt: string | null;
  source?: EnrolmentSource;
  /** Imported student who hasn't picked a start week or opened a lecture yet */
  needsStartChoice?: boolean;
  course: CourseRef & { about: string };
  progress: {
    completedLectures: number;
    totalLectures: number;
    percent: number;
    lastActivityAt: string | null;
  };
}

export interface OutlineLecture {
  id: string;
  title: string;
  type: LectureType;
  durationSeconds: number;
  isPreview: boolean;
  locked: boolean;
  completed: boolean;
  lastPositionSeconds: number;
}

export interface OutlineSection {
  id: string;
  title: string;
  lectures: OutlineLecture[];
  /** Before the week the student chose to start at but still unfinished (e.g. a lecture added later) */
  skipped?: boolean;
}

export interface CourseOutline {
  course: CourseRef & { about: string };
  enrolment: {
    id: string;
    active: boolean;
    expiresAt: string | null;
    completedAt: string | null;
    source?: EnrolmentSource;
    startSectionId?: string | null;
    needsStartChoice?: boolean;
  } | null;
  progress: {
    completedLectures: number;
    totalLectures: number;
    percent: number;
    lastActivityAt?: string | null;
  };
  /** The week the student is on now */
  currentSectionId?: string | null;
  /** The lecture to resume or start next; null when everything is done */
  nextLectureId?: string | null;
  sections: OutlineSection[];
}

export interface LectureDetail {
  id: string;
  title: string;
  type: LectureType;
  body: string | null;
  durationSeconds: number;
  isPreview: boolean;
  course: CourseRef;
  section: { id: string; title: string };
  video: { url: string; expiresAt: string } | null;
  videoStatus: VideoStatus | null;
  enrolled: boolean;
  progress: {
    lastPositionSeconds: number;
    secondsWatched: number;
    completed: boolean;
  };
  previousLectureId: string | null;
  nextLectureId: string | null;
}

export interface ContinueLearning {
  course: CourseRef;
  section?: { id: string; title: string };
  lecture: {
    id: string;
    title: string;
    type: LectureType;
    durationSeconds?: number;
  };
  lastPositionSeconds: number;
  completed: boolean;
}

export interface ProgressResult {
  tracked: boolean;
  completed: boolean;
  lastPositionSeconds?: number;
  secondsWatched?: number;
}
