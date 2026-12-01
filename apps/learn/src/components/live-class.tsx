"use client";

import { CalendarPlus, ExternalLink, MapPin, Radio } from "lucide-react";

import {
  calendarFile,
  calendarFileName,
  dayLabel,
  isLive,
  timeRange,
  type LiveClass,
} from "@/lib/schedule";

/** Downloads the class as a calendar file (opens in Google, Apple or Outlook calendars). */
function addToCalendar(item: LiveClass) {
  const blob = new Blob([calendarFile(item)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = calendarFileName(item);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One live class: when, what, who, where, and Add to calendar. */
export function LiveClassItem({
  item,
  showDay = true,
  past = false,
}: {
  item: LiveClass;
  showDay?: boolean;
  past?: boolean;
}) {
  const live = !past && isLive(item);
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-[13px] leading-[18px] font-semibold tabular-nums">
          {showDay ? `${dayLabel(item.date)} · ` : ""}
          {timeRange(item)}
        </span>
        {live ? (
          <span className="bg-ok-soft text-ok inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold">
            <Radio className="size-3.5" strokeWidth={1.5} aria-hidden /> On now
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
          {item.topic}
        </span>
        <span className="text-ink-muted text-[13px] leading-[18px] [overflow-wrap:anywhere]">
          {item.tutor ? `With ${item.tutor.name} · ` : ""}
          {item.cohort.title}
        </span>
      </div>
      {past ? null : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {item.venue && item.isLink ? (
            <a
              href={item.venue}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center gap-2 rounded-md text-[15px] font-semibold no-underline ${live ? "bg-action px-4 text-white" : "text-action"}`}
            >
              {live ? "Join the class now" : "Join link"}
              <ExternalLink className="size-4" strokeWidth={1.5} aria-hidden />
              <span className="sr-only">
                {" "}
                for {item.topic} (opens in a new tab)
              </span>
            </a>
          ) : item.venue ? (
            <span className="inline-flex min-h-11 items-center gap-1.5 text-[15px] [overflow-wrap:anywhere]">
              <MapPin
                className="text-ink-muted size-4 shrink-0"
                strokeWidth={1.5}
                aria-hidden
              />
              {item.venue}
            </span>
          ) : (
            <span className="text-ink-muted inline-flex min-h-11 items-center text-[13px]">
              Place to be confirmed
            </span>
          )}
          <button
            type="button"
            onClick={() => addToCalendar(item)}
            className="text-action inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold"
          >
            <CalendarPlus className="size-4" strokeWidth={1.5} aria-hidden />
            Add to calendar
            <span className="sr-only">
              {" "}
              ({item.topic}, {dayLabel(item.date)})
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
