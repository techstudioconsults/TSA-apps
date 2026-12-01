"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useSendStudentPasswordLinkMutation } from "@/services/students/students.queries";
import { apiError, formatDate } from "../../learning/_components/utils";

/** Emails a set-password link (not set up yet) or a reset link (password set). */
export function ResendLinkButton({
  student,
}: {
  student: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      passwordSet: boolean;
    };
  };
}) {
  const send = useSendStudentPasswordLinkMutation();
  const name = `${student.user.firstName} ${student.user.lastName}`.trim();
  const label = student.user.passwordSet
    ? "Email reset link"
    : "Resend set-password link";
  return (
    <button
      type="button"
      disabled={send.isPending}
      aria-label={`${label} to ${name}`}
      onClick={async () => {
        try {
          const result = await send.mutateAsync(student.user.id);
          toast.success(
            `Link sent to ${student.user.email}. It works until ${formatDate(result.expiresAt)}.`,
          );
        } catch (err) {
          toast.error(apiError(err));
        }
      }}
      className="hover:bg-muted inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
    >
      {send.isPending ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
      ) : (
        <KeyRound className="size-3.5" aria-hidden />
      )}
      {send.isPending ? "Sending…" : label}
    </button>
  );
}
