"use client";

import { ExternalLink, MapPin } from "lucide-react";

import type { LiveClass } from "@/services/live-classes/live-classes.types";

/** Room name, or a join link that opens in a new tab. */
export function Venue({
  item,
}: {
  item: Pick<LiveClass, "venue" | "isLink" | "topic">;
}) {
  if (!item.venue)
    return <span className="text-muted-foreground">Place not set yet</span>;
  if (item.isLink)
    return (
      <a
        href={item.venue}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary inline-flex items-center gap-1 font-semibold [overflow-wrap:anywhere] hover:underline"
      >
        Join link <ExternalLink className="size-3.5 shrink-0" aria-hidden />
        <span className="sr-only">for {item.topic} (opens in a new tab)</span>
      </a>
    );
  return (
    <span className="inline-flex items-start gap-1 [overflow-wrap:anywhere]">
      <MapPin
        className="text-muted-foreground mt-0.5 size-3.5 shrink-0"
        aria-hidden
      />
      {item.venue}
    </span>
  );
}
