"use client";

import axios from "axios";
import Link from "next/link";

import { ErrorEmptyState } from "@workspace/ui/lib";
import { apiError } from "./utils";

/**
 * Error state for a course or lecture page. A 403 means a tutor opened a course
 * that isn't assigned to them: say so and point to their courses, since
 * trying again can't help.
 */
export function LoadError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  if (status === 403 || status === 404)
    return (
      <div className="bg-background flex max-w-[640px] flex-col gap-2 rounded-lg border p-6">
        <h1 className="text-lg font-semibold">
          {status === 403
            ? "This course isn't assigned to you"
            : "We couldn't find that"}
        </h1>
        <p className="text-muted-foreground text-sm">{apiError(error)}</p>
        <Link
          href={status === 403 ? "/my-courses" : "/learning"}
          className="text-primary w-fit text-sm font-semibold hover:underline"
        >
          {status === 403 ? "Back to My courses" : "Back to Course content"}
        </Link>
      </div>
    );
  return <ErrorEmptyState onRetry={onRetry} />;
}
