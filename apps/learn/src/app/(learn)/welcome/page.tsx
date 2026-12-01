"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoadingBlock } from "@/components/page-state";
import { learnService } from "@/services/learn/learn.service";
import { usePrimaryCourse } from "@/services/learn/learn.queries";

/**
 * Where a student lands right after setting their password:
 * imported students choose their start week, new students go straight into their first lecture,
 * and anyone who already has progress goes Home.
 */
export default function WelcomePage() {
  const router = useRouter();
  const { primary, isLoading, isError } = usePrimaryCourse();

  useEffect(() => {
    if (isLoading) return;
    if (isError || !primary || !primary.active) {
      router.replace("/");
      return;
    }
    const slug = primary.course.slug ?? primary.course.id;
    if (primary.needsStartChoice) {
      router.replace(`/start/${slug}`);
      return;
    }
    if (primary.progress.lastActivityAt) {
      router.replace("/");
      return;
    }
    let cancelled = false;
    learnService
      .outline(slug)
      .then((outline) => {
        if (cancelled) return;
        router.replace(
          outline.nextLectureId
            ? `/lectures/${outline.nextLectureId}?welcome=1`
            : "/",
        );
      })
      .catch(() => !cancelled && router.replace("/"));
    return () => {
      cancelled = true;
    };
  }, [isLoading, isError, primary, router]);

  return (
    <main
      id="main"
      className="mx-auto flex max-w-[640px] flex-col gap-4 px-4 py-14"
    >
      <LoadingBlock label="Getting your course ready" lines={2} />
      <p className="text-ink-muted m-0 text-[13px]">
        Taking a while? <Link href="/">Go to Home</Link>.
      </p>
    </main>
  );
}
