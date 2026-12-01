export interface LiveClass {
  id: string;
  topic: string;
  // Lagos (WAT) wall-clock date and time, as staff typed them
  date: string;
  time: string;
  durationMinutes: number;
  startsAt: string;
  endsAt: string;
  venue: string | null;
  isLink: boolean;
  seriesId: string | null;
  cohort: { id: string; title: string };
  course: { id: string; title: string } | null;
  tutor: { id: string; name: string } | null;
}

export interface LiveClassWeek {
  timeZone: string;
  today: string;
  from: string;
  to: string;
  classes: LiveClass[];
}

export interface NewLiveClass {
  cohortId: string;
  topic: string;
  date: string;
  time: string;
  durationMinutes: number;
  venue: string;
  tutorId: string | null;
  repeatWeekly: boolean;
}

export type LiveClassChanges = Partial<
  Pick<NewLiveClass, "topic" | "date" | "time" | "durationMinutes" | "tutorId">
> & { venue?: string | null };

export interface CohortOption {
  id: string;
  title: string;
  course: { id: string; title: string } | null;
}
