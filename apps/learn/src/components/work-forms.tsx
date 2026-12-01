"use client";

import { Check, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Notice } from "@/components/notice";
import { ProgressBar } from "@/components/progress-bar";
import { errorMessage } from "@/lib/http/http";
import { unanswered, type WorkDetail } from "@/lib/work";
import { useSaveWork } from "@/services/learn/learn.queries";

const card =
  "border-line flex flex-col gap-4 rounded-[10px] border bg-white p-4 shadow-[0_1px_2px_rgba(11,27,51,0.08)] sm:p-5";
const input =
  "text-ink border-line-strong h-12 w-full min-w-0 rounded-md border bg-white px-3.5 text-[15px]";
const textarea =
  "text-ink border-line-strong w-full min-w-0 rounded-md border bg-white px-3.5 py-3 text-[15px]";
const primaryBtn =
  "bg-action inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 text-[15px] font-semibold text-white disabled:opacity-60";
const secondaryBtn =
  "border-line-strong text-ink inline-flex min-h-12 items-center justify-center gap-2 rounded-md border bg-white px-5 text-[15px] font-semibold disabled:opacity-60";

const LINK = /^https?:\/\/\S+$/i;

/** Hand in a link and/or typed work. Saves drafts until handed in; a new version can be sent until marked. */
export function AssignmentForm({
  work,
  onDone,
}: {
  work: WorkDetail;
  onDone: (message: string) => void;
}) {
  const uid = useId();
  const saved = work.submission;
  const [link, setLink] = useState(saved?.link ?? "");
  const [text, setText] = useState(saved?.text ?? "");
  const [note, setNote] = useState(saved?.note ?? "");
  const [errors, setErrors] = useState<{
    link?: string;
    text?: string;
    form?: string;
  }>({});
  const draft = useSaveWork(work.id, "draft");
  const submit = useSaveWork(work.id, "submit");
  const handedIn = work.state === "submitted";
  const busy = draft.isPending || submit.isPending;

  const validate = (forSubmit: boolean) => {
    const next: typeof errors = {};
    if (link.trim() && !LINK.test(link.trim()))
      next.link =
        "Links start with https:// and have no spaces, like https://github.com/your-name/project.";
    if (forSubmit && !link.trim() && !text.trim())
      next.form =
        work.acceptsLink && work.acceptsText
          ? "Add a link or type your work first."
          : work.acceptsLink
            ? "Add the link to your work first."
            : "Type your work first.";
    setErrors(next);
    const first = next.link
      ? `${uid}-link`
      : next.form
        ? work.acceptsLink
          ? `${uid}-link`
          : `${uid}-text`
        : null;
    if (first) document.getElementById(first)?.focus();
    return !first;
  };
  const payload = () => ({
    link: work.acceptsLink ? link.trim() || null : null,
    text: work.acceptsText ? (text.trim() ? text : null) : null,
    note: note.trim() || null,
  });

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!validate(true)) return;
        try {
          const result = await submit.mutateAsync(payload());
          onDone(
            result.submission?.late
              ? "Handed in. It was after the due time, so it's marked late."
              : "Handed in. Your tutor will mark it.",
          );
        } catch (err) {
          setErrors({
            form: errorMessage(err, "We couldn't hand it in. Try again."),
          });
        }
      }}
      className={card}
      aria-labelledby={`${uid}-h`}
    >
      <h2 id={`${uid}-h`} className="font-display m-0 text-lg font-semibold">
        Your work
      </h2>
      {work.acceptsLink ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-link`} className="text-[13px] font-medium">
            Link to your work
          </label>
          <input
            id={`${uid}-link`}
            type="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              if (errors.link || errors.form) setErrors({});
            }}
            aria-invalid={Boolean(errors.link)}
            aria-describedby={
              errors.link ? `${uid}-link-error` : `${uid}-link-hint`
            }
            placeholder="https://github.com/your-name/project"
            className={`${input} ${errors.link ? "border-bad" : ""}`}
          />
          {errors.link ? (
            <p id={`${uid}-link-error`} className="text-bad m-0 text-[13px]">
              {errors.link}
            </p>
          ) : (
            <p
              id={`${uid}-link-hint`}
              className="text-ink-muted m-0 text-[13px]"
            >
              A GitHub, Figma or Google Drive link. Make sure your tutor can
              open it.
            </p>
          )}
        </div>
      ) : null}
      {work.acceptsText ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${uid}-text`} className="text-[13px] font-medium">
            {work.acceptsLink
              ? "Or type your work here"
              : "Type your work here"}
          </label>
          <textarea
            id={`${uid}-text`}
            rows={8}
            value={text}
            maxLength={50000}
            onChange={(e) => {
              setText(e.target.value);
              if (errors.form) setErrors({});
            }}
            className={textarea}
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-note`} className="text-[13px] font-medium">
          Note to your tutor (optional)
        </label>
        <textarea
          id={`${uid}-note`}
          rows={3}
          value={note}
          maxLength={2000}
          onChange={(e) => setNote(e.target.value)}
          className={textarea}
        />
      </div>
      {errors.form ? (
        <p role="alert" className="text-bad m-0 text-[15px]">
          {errors.form}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="submit" disabled={busy} className={primaryBtn}>
          {submit.isPending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : null}
          {handedIn
            ? "Send this new version"
            : work.state === "resubmit"
              ? "Hand it in again"
              : "Hand it in"}
        </button>
        {!handedIn ? (
          <button
            type="button"
            disabled={busy}
            className={secondaryBtn}
            onClick={async () => {
              if (!validate(false)) return;
              try {
                await draft.mutateAsync(payload());
                onDone(
                  "Draft saved. Only you can see it until you hand it in.",
                );
              } catch (err) {
                setErrors({
                  form: errorMessage(
                    err,
                    "We couldn't save your draft. Try again.",
                  ),
                });
              }
            }}
          >
            {draft.isPending ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : null}
            Save draft
          </button>
        ) : null}
      </div>
      <p className="text-ink-muted m-0 text-[13px]">
        You can change it until your tutor marks it.{" "}
        {work.dueAt ? "After the due time it still goes in, marked late." : ""}
      </p>
    </form>
  );
}

/** One question at a time. Answers save as you go; the score shows when you finish. */
export function QuizRunner({
  work,
  onDone,
}: {
  work: WorkDetail;
  onDone: (message: string) => void;
}) {
  const uid = useId();
  const count = work.questions.length;
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array.from(
      { length: count },
      (_, i) => work.submission?.answers?.[i] ?? null,
    ),
  );
  const firstOpen = answers.findIndex((a) => a === null);
  const [index, setIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [error, setError] = useState<string | null>(null);
  const draft = useSaveWork(work.id, "draft");
  const submit = useSaveWork(work.id, "submit");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const q = work.questions[index]!;
  const missing = unanswered(answers, count);
  const answeredCount = count - missing.length;

  // Move focus to the new question for keyboard and screen reader users (not on first load)
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [index]);
  const go = (next: number) => {
    moved.current = true;
    setError(null);
    setIndex(next);
  };

  const choose = (option: number) => {
    const next = answers.map((a, i) => (i === index ? option : a));
    setAnswers(next);
    setError(null);
    // Saved as they go, so leaving and coming back keeps their answers
    draft.mutate({ answers: next });
  };

  const finish = async () => {
    if (missing.length) {
      setError(
        `Answer every question first. Still to answer: ${missing.map((n) => `question ${n}`).join(", ")}.`,
      );
      return;
    }
    try {
      const result = await submit.mutateAsync({ answers });
      const s = result.submission;
      onDone(
        `You scored ${s?.mark} out of ${result.maxMarks}${s?.passed ? ". You passed." : `. You need ${result.passMark} to pass.`}`,
      );
    } catch (err) {
      setError(errorMessage(err, "We couldn't send your answers. Try again."));
    }
  };

  return (
    <section aria-labelledby={`${uid}-q`} className={card}>
      <div className="flex flex-col gap-2">
        <p className="text-ink-muted m-0 text-[13px]">
          Question {index + 1} of {count} · {answeredCount} answered
        </p>
        <ProgressBar
          value={Math.round((answeredCount / count) * 100)}
          label="Questions answered"
        />
      </div>
      <h2
        id={`${uid}-q`}
        ref={heading}
        tabIndex={-1}
        className="font-display m-0 text-lg leading-7 font-semibold outline-none [overflow-wrap:anywhere]"
      >
        {q.text}
      </h2>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="text-ink-muted mb-1 text-[13px]">
          Choose one answer
        </legend>
        {q.options.map((option, j) => {
          const on = answers[index] === j;
          return (
            <label
              key={j}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-[15px] ${on ? "border-action bg-action-soft" : "border-line bg-white"}`}
            >
              <input
                type="radio"
                name={`${uid}-answer`}
                className="size-5 shrink-0"
                checked={on}
                onChange={() => choose(j)}
              />
              <span className="[overflow-wrap:anywhere]">{option}</span>
            </label>
          );
        })}
      </fieldset>
      {error ? (
        <p role="alert" className="text-bad m-0 text-[15px]">
          {error}
        </p>
      ) : null}
      <div className="flex gap-3">
        <button
          type="button"
          className={`${secondaryBtn} flex-1`}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          Previous
        </button>
        {index < count - 1 ? (
          <button
            type="button"
            className={`${primaryBtn} flex-1`}
            onClick={() => go(index + 1)}
          >
            Next question
          </button>
        ) : (
          <button
            type="button"
            className={`${primaryBtn} flex-1`}
            disabled={submit.isPending}
            onClick={finish}
          >
            {submit.isPending ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : null}
            Finish quiz
          </button>
        )}
      </div>
      <p className="text-ink-muted m-0 text-[13px]" role="status">
        {draft.isPending
          ? "Saving…"
          : draft.isError
            ? "Couldn't save that answer. It will try again when you choose another."
            : "Your answers are saved as you go. You see your score when you finish."}
      </p>
    </section>
  );
}

/** After a quiz is marked: each question, their answer and the right one. */
export function QuizResults({ work }: { work: WorkDetail }) {
  const answers = work.submission?.answers ?? [];
  return (
    <section aria-labelledby="answers-h" className={card}>
      <h2 id="answers-h" className="font-display m-0 text-lg font-semibold">
        Your answers
      </h2>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {work.questions.map((q, i) => {
          const chosen = answers[i];
          const right = chosen === q.correctIndex;
          return (
            <li key={q.id} className="flex flex-col gap-2">
              <p className="m-0 text-[15px] font-semibold [overflow-wrap:anywhere]">
                {i + 1}. {q.text}
              </p>
              <p
                className={`m-0 flex items-start gap-2 text-[15px] ${right ? "text-ok" : "text-bad"}`}
              >
                {right ? (
                  <Check className="mt-0.5 size-5 shrink-0" aria-hidden />
                ) : (
                  <X className="mt-0.5 size-5 shrink-0" aria-hidden />
                )}
                <span>
                  {right ? "Right: " : "Your answer: "}
                  {chosen !== null && chosen !== undefined
                    ? q.options[chosen]
                    : "not answered"}
                </span>
              </p>
              {!right && q.correctIndex !== undefined ? (
                <p className="text-ink m-0 text-[15px]">
                  Correct answer:{" "}
                  <span className="font-semibold">
                    {q.options[q.correctIndex]}
                  </span>
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The mark, pass or not, and the tutor's feedback. */
export function MarkCard({ work }: { work: WorkDetail }) {
  const s = work.submission!;
  return (
    <section aria-labelledby="mark-h" className={card}>
      <h2 id="mark-h" className="font-display m-0 text-lg font-semibold">
        Your mark
      </h2>
      <p className="m-0 flex items-baseline gap-2">
        <span className="font-display text-[34px] leading-[40px] font-bold tabular-nums">
          {s.mark}
        </span>
        <span className="text-ink-muted text-[15px]">
          out of {work.maxMarks}
        </span>
      </p>
      {s.passed ? (
        <Notice tone="success" title="You passed">
          This counts toward your certificate.
        </Notice>
      ) : (
        <Notice tone="caution" title={`You need ${work.passMark} to pass`}>
          Message your tutor if you&apos;d like to try again.
        </Notice>
      )}
      {s.feedback ? (
        <p className="m-0 text-[15px] leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">
          {s.feedback}
        </p>
      ) : null}
      <p className="text-ink-muted m-0 text-[13px]">
        {work.kind === "quiz"
          ? "Marked automatically"
          : s.markedBy
            ? `Marked by ${s.markedBy}`
            : "Marked"}
      </p>
    </section>
  );
}
