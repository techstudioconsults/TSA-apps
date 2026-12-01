/** Live class dates and times are Lagos wall-clock time (WAT). These helpers never shift them by the viewer's zone. */

export const CLASS_TIME_ZONE = "Africa/Lagos";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);

export function isDate(value: string | null | undefined): value is string {
  return Boolean(
    value && DATE.test(value) && !Number.isNaN(utc(value).getTime()),
  );
}

export function lagosToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLASS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(date: string, days: number): string {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The Monday of the week holding this date. */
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
  const sameYear = f.getUTCFullYear() === t.getUTCFullYear();
  const left = f.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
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
  const [h, m] = time.split(":").map(Number);
  const hour = (h ?? 0) % 12 || 12;
  return `${hour}:${String(m ?? 0).padStart(2, "0")} ${(h ?? 0) < 12 ? "AM" : "PM"}`;
}

/** "18:00" + 90 -> "19:30" */
export function endTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = ((h ?? 0) * 60 + (m ?? 0) + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function lengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} ${h === 1 ? "hour" : "hours"}`;
}

export const LENGTHS = [30, 45, 60, 90, 120, 150, 180, 240];

/** "Tue 8 Dec, 11:59 PM WAT", or "No due date". */
export function dueLabel(date: string | null, time: string | null): string {
  if (!date) return "No due date";
  return `${dayLabel(date, "short")}, ${timeLabel(time || "23:59")} WAT`;
}
