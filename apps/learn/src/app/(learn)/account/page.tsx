"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LogOut, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Notice } from "@/components/notice";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { PasswordField } from "@/components/password-field";
import { Certificates } from "@/components/certificates";
import { SiteHeader, useLogout } from "@/components/site-header";
import { TextField } from "@/components/text-field";
import { formatWhatsApp, supportLink } from "@/lib/config";
import { errorMessage } from "@/lib/http/http";
import { passwordProblems } from "@/lib/password-rules";
import {
  useChangePassword,
  useCurrentUser,
  useUpdateName,
} from "@/services/auth/auth.queries";

const card =
  "border-line flex flex-col gap-4 rounded-[10px] border bg-white p-5 shadow-[0_1px_2px_rgba(11,27,51,0.08)] sm:p-6";
const primary =
  "bg-action hover:bg-action-hover flex h-12 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white disabled:opacity-70 sm:w-fit";

const nameSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your first name")
    .max(60, "Keep it under 60 characters"),
  lastName: z
    .string()
    .trim()
    .min(1, "Enter your last name")
    .max(60, "Keep it under 60 characters"),
});

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: z.string().superRefine((value, ctx) => {
      const problems = passwordProblems(value);
      if (problems.length)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Password needs: ${problems.join(", ").toLowerCase()}`,
        });
    }),
    confirm: z.string().min(1, "Type the new password again"),
  })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match",
  })
  .refine((values) => values.password !== values.current, {
    path: ["password"],
    message: "Choose a password you haven't used here",
  });

function NameForm({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  const update = useUpdateName();
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<z.infer<typeof nameSchema>>({
    resolver: zodResolver(nameSchema),
    defaultValues: { firstName, lastName },
  });

  useEffect(() => reset({ firstName, lastName }), [firstName, lastName, reset]);

  const onSubmit = async (values: z.infer<typeof nameSchema>) => {
    setSaved(false);
    try {
      await update.mutateAsync(values);
      setSaved(true);
    } catch {
      // Shown below the fields from update.error
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="First name"
          autoComplete="given-name"
          error={errors.firstName?.message}
          {...register("firstName")}
        />
        <TextField
          label="Last name"
          autoComplete="family-name"
          error={errors.lastName?.message}
          {...register("lastName")}
        />
      </div>
      {update.isError ? (
        <Notice tone="danger" role="alert">
          {errorMessage(update.error, "We couldn't save your name. Try again.")}
        </Notice>
      ) : null}
      <div
        role="status"
        aria-live="polite"
        className="text-ok m-0 text-[13px] empty:hidden"
      >
        {saved && !isDirty ? "Your name is saved." : ""}
      </div>
      <button type="submit" disabled={update.isPending} className={primary}>
        {update.isPending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : null}
        Save name
      </button>
    </form>
  );
}

function PasswordForm() {
  const change = useChangePassword();
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: "", password: "", confirm: "" },
  });

  const onSubmit = async (values: z.infer<typeof passwordSchema>) => {
    setSaved(false);
    try {
      await change.mutateAsync({
        currentPassword: values.current,
        password: values.password,
      });
      reset();
      setSaved(true);
    } catch {
      // Shown below the fields from change.error
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        error={errors.current?.message}
        {...register("current")}
      />
      <PasswordField
        label="New password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <p className="text-ink-muted -mt-2 mb-0 text-[13px]">
        At least 8 characters, with a letter and a number.
      </p>
      <PasswordField
        label="Type the new password again"
        autoComplete="new-password"
        error={errors.confirm?.message}
        {...register("confirm")}
      />
      {change.isError ? (
        <Notice tone="danger" role="alert">
          {errorMessage(
            change.error,
            "We couldn't change your password. Try again.",
          )}
        </Notice>
      ) : null}
      <div
        role="status"
        aria-live="polite"
        className="text-ok m-0 text-[13px] empty:hidden"
      >
        {saved
          ? "Your password is changed. Use the new one next time you log in."
          : ""}
      </div>
      <button type="submit" disabled={change.isPending} className={primary}>
        {change.isPending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : null}
        Change password
      </button>
    </form>
  );
}

export default function AccountPage() {
  const me = useCurrentUser();
  const logout = useLogout();

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
          Account
        </h1>
        {me.isLoading ? (
          <LoadingBlock label="Loading your account" lines={2} />
        ) : me.isError || !me.data ? (
          <ErrorBlock
            message={errorMessage(me.error, "We couldn't load your account.")}
            onRetry={() => me.refetch()}
          />
        ) : (
          <>
            <section aria-labelledby="profile-heading" className={card}>
              <div className="flex flex-col gap-1">
                <h2
                  id="profile-heading"
                  className="font-display m-0 text-xl leading-7 font-bold"
                >
                  Your details
                </h2>
                <p className="text-ink-muted m-0 text-[13px] [overflow-wrap:anywhere]">
                  You log in with{" "}
                  <span className="text-ink font-semibold">
                    {me.data.email}
                  </span>
                  . To change your email, message us on WhatsApp.
                </p>
              </div>
              <NameForm
                firstName={me.data.firstName}
                lastName={me.data.lastName}
              />
            </section>

            <section aria-labelledby="password-heading" className={card}>
              <h2
                id="password-heading"
                className="font-display m-0 text-xl leading-7 font-bold"
              >
                Password
              </h2>
              <PasswordForm />
            </section>

            <Certificates className={card} />

            <section aria-labelledby="help-heading" className={card}>
              <h2
                id="help-heading"
                className="font-display m-0 text-xl leading-7 font-bold"
              >
                Help
              </h2>
              <a
                href={supportLink(
                  "Hello Tech Studio Academy, I need help with the learning site.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-action flex min-h-11 w-fit items-center gap-2 text-[15px] font-semibold no-underline"
              >
                <MessageCircle
                  className="size-5"
                  strokeWidth={1.5}
                  aria-hidden
                />
                Message us on WhatsApp, {formatWhatsApp()}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </section>

            <button
              type="button"
              onClick={logout}
              className="border-line-strong text-ink flex h-12 items-center justify-center gap-2 rounded-[10px] border bg-white px-5 text-[15px] font-semibold sm:w-fit"
            >
              <LogOut className="size-5" strokeWidth={1.5} aria-hidden /> Log
              out
            </button>
          </>
        )}
      </main>
    </>
  );
}
