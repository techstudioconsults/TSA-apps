import type {
  PaymentState,
  StudentStatus,
} from "@/services/students/students.types";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

/** Plain words and a colour for each student status (see the API's student-status.ts for the rules). */
export const STATUS: Record<
  StudentStatus,
  { label: string; tone: Tone; hint: string }
> = {
  active: {
    label: "Active",
    tone: "success",
    hint: "Watched a lecture in the last 14 days",
  },
  not_set_up: {
    label: "Not set up yet",
    tone: "warning",
    hint: "Has access but hasn't chosen a password",
  },
  not_started: {
    label: "Not started",
    tone: "warning",
    hint: "Set up, but hasn't opened a lecture",
  },
  gone_quiet: {
    label: "Gone quiet",
    tone: "warning",
    hint: "No lecture opened in 14 days",
  },
  access_ending: {
    label: "Access ending",
    tone: "warning",
    hint: "Access ends within 30 days",
  },
  finished: {
    label: "Finished",
    tone: "success",
    hint: "Watched every lecture",
  },
  access_ended: {
    label: "Access ended",
    tone: "neutral",
    hint: "Their access date has passed",
  },
  starts_later: {
    label: "Starts later",
    tone: "info",
    hint: "Access starts on a later date",
  },
  no_access: {
    label: "No course access",
    tone: "neutral",
    hint: "Not enrolled in any course",
  },
};

/** The order statuses appear in the filter. */
export const STATUS_ORDER: StudentStatus[] = [
  "not_set_up",
  "not_started",
  "gone_quiet",
  "access_ending",
  "active",
  "finished",
  "access_ended",
  "starts_later",
  "no_access",
];

export const PAYMENT: Record<PaymentState, { label: string; tone: Tone }> = {
  owed: { label: "Balance owed", tone: "danger" },
  paid: { label: "Paid in full", tone: "success" },
  no_fee: { label: "No fee", tone: "neutral" },
};

export const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

/** "today", "yesterday", "3 days ago", "23 days ago", "4 months ago" */
export function lastSeen(
  value: string | null | undefined,
  now = new Date(),
): string {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Never";
  const days = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 60) return `${days} days ago`;
  const months = Math.round(days / 30);
  if (months < 24) return `${months} months ago`;
  return `${Math.round(days / 365)} years ago`;
}

/** wa.me link for a student's WhatsApp number, or null when it isn't usable. */
export function whatsAppLink(
  number: string | null | undefined,
  message?: string,
): string | null {
  let digits = (number ?? "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11)
    digits = `234${digits.slice(1)}`;
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
