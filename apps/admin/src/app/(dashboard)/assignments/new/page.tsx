"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { RoleGate } from "../../learning/_components/role-gate";
import { AssignmentEditor } from "../_components/editor";

export default function NewAssignmentPage() {
  return (
    <RoleGate allow="content">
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
            <ChevronRight className="size-3.5" aria-hidden />
            <span>New</span>
          </nav>
          <h1 className="text-2xl font-bold">Create an assignment or quiz</h1>
        </div>
        <AssignmentEditor />
      </div>
    </RoleGate>
  );
}
