import { describe, expect, it } from "vitest";

import {
  calendarFile,
  dayLabel,
  groupSchedule,
  isLive,
  rangeLabel,
  timeLabel,
  timeRange,
  type LiveClass,
} from "../lib/schedule";

// Lagos is UTC+1, so a 10:00 WAT class starts at 09:00 UTC
function cls(
  id: string,
  date: string,
  time: string,
  minutes = 120,
  extra: Partial<LiveClass> = {},
): LiveClass {
  const [h, m] = time.split(":").map(Number);
  const start = new Date(
    Date.UTC(
      +date.slice(0, 4),
      +date.slice(5, 7) - 1,
      +date.slice(8, 10),
      h - 1,
      m,
    ),
  );
  return {
    id,
    topic: `Class ${id}`,
    date,
    time,
    durationMinutes: minutes,
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + minutes * 60_000).toISOString(),
    venue: "Room 3, Yaba",
    isLink: false,
    cohort: { id: "c", title: "Fullstack Nov 2026" },
    course: null,
    tutor: { id: "t", name: "Bola Tutor" },
    ...extra,
  };
}

describe("schedule labels", () => {
  it("formats WAT times and days without the viewer's time zone", () => {
    expect(timeLabel("00:30")).toBe("12:30 AM");
    expect(timeLabel("12:00")).toBe("12:00 PM");
    expect(timeLabel("18:05")).toBe("6:05 PM");
    expect(timeRange({ time: "18:00", durationMinutes: 90 })).toBe(
      "6:00 PM to 7:30 PM WAT",
    );
    expect(timeRange({ time: "23:00", durationMinutes: 120 })).toBe(
      "11:00 PM to 1:00 AM WAT",
    );
    expect(dayLabel("2026-12-03")).toBe("Thursday 3 Dec");
    expect(rangeLabel("2026-11-30", "2026-12-06")).toBe("30 Nov to 6 Dec 2026");
    expect(rangeLabel("2026-12-28", "2027-01-03")).toBe(
      "28 Dec 2026 to 3 Jan 2027",
    );
  });
});

describe("groupSchedule", () => {
  // Tuesday 1 Dec 2026, 12:00 UTC (13:00 WAT)
  const now = new Date("2026-12-01T12:00:00Z");
  const classes = [
    cls("past-week", "2026-11-24", "10:00"),
    cls("this-morning", "2026-12-01", "09:00"), // ended 11:00 WAT
    cls("now", "2026-12-01", "12:00"), // 12:00 to 14:00 WAT: on now
    cls("tonight", "2026-12-01", "18:00"),
    cls("sunday", "2026-12-06", "10:00"),
    cls("next-mon", "2026-12-07", "10:00"),
    cls("in-3-weeks", "2026-12-22", "10:00"),
  ];
  const g = groupSchedule(classes, "2026-12-01", now);

  it("puts unfinished classes into this week, next week and later", () => {
    expect(g.thisWeek.map((c) => c.id)).toEqual(["now", "tonight", "sunday"]);
    expect(g.nextWeek.map((c) => c.id)).toEqual(["next-mon"]);
    expect(g.later.map((c) => c.id)).toEqual(["in-3-weeks"]);
  });

  it("lists finished classes newest first", () => {
    expect(g.past.map((c) => c.id)).toEqual(["this-morning", "past-week"]);
  });

  it("picks the class on now as next", () => {
    expect(g.next?.id).toBe("now");
    expect(isLive(g.next!, now)).toBe(true);
    expect(isLive(classes[3], now)).toBe(false);
  });

  it("copes with nothing scheduled", () => {
    expect(groupSchedule([], "2026-12-01", now)).toEqual({
      thisWeek: [],
      nextWeek: [],
      later: [],
      past: [],
      next: null,
    });
  });
});

describe("calendarFile", () => {
  const link = cls("abc", "2026-12-03", "18:00", 90, {
    topic: "Forms, validation; and errors",
    venue: "https://meet.google.com/abc-defg-hij",
    isLink: true,
  });
  const ics = calendarFile(link, new Date("2026-12-01T12:00:00Z"));

  it("uses UTC times that match WAT", () => {
    expect(ics).toContain("DTSTART:20261203T170000Z");
    expect(ics).toContain("DTEND:20261203T183000Z");
  });

  it("escapes text and carries the join link", () => {
    expect(ics).toContain("SUMMARY:Forms\\, validation\\; and errors");
    expect(ics).toContain("URL:https://meet.google.com/abc-defg-hij");
    expect(ics).toContain("LOCATION:https://meet.google.com/abc-defg-hij");
    expect(ics).toContain("UID:abc@techstudioacademy.com");
  });

  it("uses CRLF lines no longer than 75 characters", () => {
    expect(ics.endsWith("\r\n")).toBe(true);
    for (const line of ics.split("\r\n"))
      expect(line.length).toBeLessThanOrEqual(75);
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
  });

  it("leaves out an empty place", () => {
    expect(calendarFile({ ...link, venue: null, isLink: false })).not.toContain(
      "LOCATION:",
    );
  });
});
