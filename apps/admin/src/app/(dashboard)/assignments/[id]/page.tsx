"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useAssignmentQuery } from "@/services/assignments/assignments.queries";
import { LoadError } from "../../learning/_components/load-error";
import { RoleGate } from "../../learning/_components/role-gate";
import { AssignmentEditor } from "../_components/editor";

function EditView({ id }: { id: string }) {
  const assignment = useAssignmentQuery(id);
  if (assignment.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading"
        className="bg-muted h-60 animate-pulse rounded-lg"
      />
    );
  if (assignment.isError || !assignment.data)
    return <LoadError error={assignment.error} onRetry={assignment.refetch} />;
  const a = assignment.data;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-1 text-sm"
        >
          <Link
            href="/assignments?tab=all"
            className="text-primary hover:underline"
          >
            Assignments
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{a.title}</span>
        </nav>
        <h1 className="text-2xl font-bold [overflow-wrap:anywhere]">
          {a.title}
        </h1>
        <p className="text-muted-foreground text-sm">
          {a.course.title} · {a.counts.handedIn} of {a.counts.students} students
          handed in · {a.counts.toMark} to mark
        </p>
      </div>
      <AssignmentEditor key={a.id} initial={a} />
    </div>
  );
}

export default function EditAssignmentPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RoleGate allow="content">
      <EditView id={id} />
    </RoleGate>
  );
}
