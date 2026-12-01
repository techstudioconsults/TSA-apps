/**
 * Live class helpers. Class dates and times are Lagos wall-clock time (WAT) and are shown as WAT
 * whatever the student's own time zone, so nothing here converts them.
 */

export interface LiveClass {
  id: string;
  topic: string;
  date: string;
  time: string;
  durationMinutes: number;
  startsAt: string;
  endsAt: string;
  venue: string | null;
  isLink: boolean;
  cohort: { id: string; title: string };
  course: { id: string; title: string } | null;
  tutor: { id: string; name: string } | null;
}

export interface Schedule {
  timeZone: string;
  today: string;
  classes: LiveClass[];
}

const utc = (date: string) => new Date(`${date}T00:00:00Z`);

export function addDays(date: string, days: number): string {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function mondayOf(date: string): string {
  return addDays(date, -((utc(date).getUTCDay() + 6) % 7));
}

/** "Thursday 3 Dec" */
export function dayLabel(
  date: string,
  weekday: "long" | "short" = "long",
): string {
  return utc(date).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday,
    day: "numeric",
    month: "short",
  });
}

/** "30 Nov to 6 Dec 2026" */
export function rangeLabel(from: string, to: string): string {
  const f = utc(from);
  const t = utc(to);
  const left = f.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(f.getUTCFullYear() === t.getUTCFullYear() ? {} : { year: "numeric" }),
  });
  const right = t.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${left} to ${right}`;
}

/** "18:00" -> "6:00 PM" */
export function timeLabel(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "6:00 PM to 8:00 PM WAT" from the class's own instants, shown in Lagos time. */
export function timeRange(
  item: Pick<LiveClass, "time" | "durationMinutes">,
): string {
  const [h = 0, m = 0] = item.time.split(":").map(Number);
  const end = (h * 60 + m + item.durationMinutes) % (24 * 60);
  const endText = `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
  return `${timeLabel(item.time)} to ${timeLabel(endText)} WAT`;
}

export interface GroupedSchedule {
  // Today and later this week (Monday to Sunday, Lagos), not yet finished
  thisWeek: LiveClass[];
  nextWeek: LiveClass[];
  later: LiveClass[];
  // Finished classes, newest first
  past: LiveClass[];
  // The first class that hasn't finished yet
  next: LiveClass | null;
}

/** Sorts a student's classes into the sections of the Schedule page. */
export function groupSchedule(
  classes: LiveClass[],
  today: string,
  now = new Date(),
): GroupedSchedule {
  const thisMonday = mondayOf(today);
  const nextMonday = addDays(thisMonday, 7);
  const afterNext = addDays(thisMonday, 14);
  const sorted = [...classes].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );
  const upcoming = sorted.filter((c) => new Date(c.endsAt) > now);
  const past = sorted.filter((c) => new Date(c.endsAt) <= now).reverse();
  return {
    thisWeek: upcoming.filter((c) => c.date < nextMonday),
    nextWeek: upcoming.filter(
      (c) => c.date >= nextMonday && c.date < afterNext,
    ),
    later: upcoming.filter((c) => c.date >= afterNext),
    past,
    next: upcoming[0] ?? null,
  };
}

/** True while the class is on. */
export function isLive(
  item: Pick<LiveClass, "startsAt" | "endsAt">,
  now = new Date(),
): boolean {
  return new Date(item.startsAt) <= now && now < new Date(item.endsAt);
}

// --- Calendar file (works with Google, Apple and Outlook calendars) -------------------------------

const icsTime = (iso: string) =>
  new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
// RFC 5545 text: escape backslash, semicolon and comma; newlines become \n
const icsText = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
// Lines longer than 75 octets are folded with CRLF + space
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = rest.slice(74);
  }
  parts.push(rest);
  return parts.join("\r\n ");
}

export function calendarFile(item: LiveClass, now = new Date()): string {
  const where = item.venue ?? "";
  const details = [
    item.cohort.title,
    item.tutor ? `With ${item.tutor.name}` : "",
    item.isLink ? `Join: ${where}` : "",
    "Tech Studio Academy",
  ].filter(Boolean);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tech Studio Academy//Live classes//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${item.id}@techstudioacademy.com`,
    `DTSTAMP:${icsTime(now.toISOString())}`,
    `DTSTART:${icsTime(item.startsAt)}`,
    `DTEND:${icsTime(item.endsAt)}`,
    `SUMMARY:${icsText(item.topic)}`,
    `DESCRIPTION:${icsText(details.join("\n"))}`,
    ...(where ? [`LOCATION:${icsText(where)}`] : []),
    ...(item.isLink ? [`URL:${icsText(where)}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(item.topic)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** A safe file name like "tsa-class-2026-12-03.ics". */
export function calendarFileName(item: Pick<LiveClass, "date">): string {
  return `tsa-class-${item.date}.ics`;
}
