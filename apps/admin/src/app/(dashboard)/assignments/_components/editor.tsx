"use client";

import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";

import {
  useCreateAssignmentMutation,
  useDeleteAssignmentMutation,
  usePublishAssignmentMutation,
  useUpdateAssignmentMutation,
} from "@/services/assignments/assignments.queries";
import type {
  AssignmentDetail,
  AssignmentForm,
  QuizQuestion,
} from "@/services/assignments/assignments.types";
import {
  useCoursesSummaryQuery,
  useCurriculumQuery,
} from "@/services/learning/learning.queries";
import { apiError } from "../../learning/_components/utils";

const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const area =
  "border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 text-sm";
const card = "bg-background flex min-w-0 flex-col gap-4 rounded-lg border p-5";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";
const iconBtn =
  "hover:bg-muted inline-flex size-9 items-center justify-center rounded-md border disabled:opacity-40";

const blankQuestion = (): QuizQuestion => ({
  text: "",
  options: ["", ""],
  correctIndex: 0,
});

type Errors = Record<string, string>;

function fromDetail(a: AssignmentDetail): AssignmentForm {
  return {
    courseId: a.course.id,
    kind: a.kind,
    title: a.title,
    instructions: a.instructions,
    sectionId: a.week?.id ?? null,
    dueDate: a.dueDate,
    dueTime: a.dueTime,
    maxMarks: a.maxMarks,
    passMark: a.passMark,
    acceptsLink: a.acceptsLink,
    acceptsText: a.acceptsText,
    questions: a.questions.map((q) => ({ ...q, options: [...q.options] })),
  };
}

/** Problems with the form, keyed by the id of the field to focus. */
function check(form: AssignmentForm): Errors {
  const e: Errors = {};
  if (!form.courseId) e.courseId = "Choose the course.";
  if (!form.title.trim()) e.title = "Give it a title.";
  if (form.kind === "assignment") {
    if (
      !Number.isInteger(form.maxMarks) ||
      form.maxMarks < 1 ||
      form.maxMarks > 1000
    )
      e.maxMarks = "Marks must be a whole number from 1 to 1000.";
    else if (form.passMark > form.maxMarks)
      e.passMark = `The pass mark can't be more than ${form.maxMarks}.`;
    if (!form.acceptsLink && !form.acceptsText)
      e.acceptsLink = "Let students hand in a link, typed text, or both.";
  } else {
    if (!form.questions.length) e["q-add"] = "Add at least one question.";
    form.questions.forEach((q, i) => {
      if (!q.text.trim()) e[`q${i}-text`] = "Write the question.";
      q.options.forEach((o, j) => {
        if (!o.trim()) e[`q${i}-o${j}`] = "Fill in this answer or remove it.";
      });
      const seen = q.options.map((o) => o.trim().toLowerCase());
      if (new Set(seen).size !== seen.length && !e[`q${i}-o0`])
        e[`q${i}-o0`] = "Two answers are the same.";
    });
    if (form.passMark > form.questions.length)
      e.passMark = `The pass mark can't be more than ${form.questions.length} (the number of questions).`;
  }
  if (!Number.isInteger(form.passMark) || form.passMark < 0)
    e.passMark = "The pass mark must be a whole number.";
  return e;
}

function Err({ id, errors }: { id: string; errors: Errors }) {
  return errors[id] ? (
    <p id={`${id}-error`} className="text-sm text-red-700">
      {errors[id]}
    </p>
  ) : null;
}

/** Create or edit an assignment or quiz. `initial` is the saved one when editing. */
export function AssignmentEditor({ initial }: { initial?: AssignmentDetail }) {
  const router = useRouter();
  const uid = useId();
  const editing = Boolean(initial);
  const taken = (initial?.counts.handedIn ?? 0) > 0;
  const courses = useCoursesSummaryQuery();
  const [form, setForm] = useState<AssignmentForm>(() =>
    initial
      ? fromDetail(initial)
      : {
          courseId: "",
          kind: "assignment",
          title: "",
          instructions: "",
          sectionId: null,
          dueDate: null,
          dueTime: "23:59",
          maxMarks: 100,
          passMark: 50,
          acceptsLink: true,
          acceptsText: false,
          questions: [blankQuestion()],
        },
  );
  // The pass mark follows the marks until someone types their own
  const [passTouched, setPassTouched] = useState(editing);
  const curriculum = useCurriculumQuery(form.courseId);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const create = useCreateAssignmentMutation();
  const update = useUpdateAssignmentMutation();
  const publish = usePublishAssignmentMutation();
  const remove = useDeleteAssignmentMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = create.isPending || update.isPending || publish.isPending;
  const id = (key: string) => `${uid}-${key}`;

  const set = (patch: Partial<AssignmentForm>) => {
    setForm((f) => {
      const next = { ...f, ...patch };
      if (!passTouched) {
        const total =
          next.kind === "quiz" ? next.questions.length : next.maxMarks;
        next.passMark = Math.ceil((Number.isFinite(total) ? total : 0) / 2);
      }
      return next;
    });
    const keys = Object.keys(patch);
    setErrors((e) => {
      const copy = { ...e };
      keys.forEach((k) => delete copy[k]);
      return copy;
    });
  };
  const setQuestion = (i: number, patch: Partial<QuizQuestion>) =>
    set({
      questions: form.questions.map((q, j) =>
        j === i ? { ...q, ...patch } : q,
      ),
    });
  const clearError = (key: string) =>
    setErrors((e) => {
      if (!e[key]) return e;
      const copy = { ...e };
      delete copy[key];
      return copy;
    });
  // Adding, moving or removing questions shifts their numbers, so old messages would point at the wrong one
  const restructure = (questions: QuizQuestion[]) => {
    set({ questions });
    setErrors((e) =>
      Object.fromEntries(
        Object.entries(e).filter(([k]) => !/^q\d/.test(k) && k !== "q-add"),
      ),
    );
  };

  const save = async (mode: "publish" | "draft" | "save") => {
    const problems = check(form);
    setErrors(problems);
    setFailure(null);
    const first = Object.keys(problems)[0];
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    try {
      if (!initial) {
        const created = await create.mutateAsync({
          form,
          publish: mode === "publish",
        });
        toast.success(
          mode === "publish"
            ? `${created.kind === "quiz" ? "Quiz" : "Assignment"} published. Students see it on their Assignments page.`
            : "Saved as a draft. Students can't see it yet.",
        );
      } else {
        await update.mutateAsync({
          id: initial.id,
          form,
          lockedQuestions: taken,
        });
        toast.success("Changes saved.");
      }
      router.push("/assignments?tab=all");
    } catch (err) {
      setFailure(apiError(err));
    }
  };

  const togglePublished = async () => {
    if (!initial) return;
    try {
      await publish.mutateAsync({
        id: initial.id,
        published: !initial.published,
      });
      toast.success(
        initial.published
          ? "Hidden from students. Work already handed in is kept."
          : "Published. Students can see it now.",
      );
    } catch (err) {
      setFailure(apiError(err));
    }
  };

  const quiz = form.kind === "quiz";
  const weeks = curriculum.data?.sections ?? [];
  const described = (key: string) =>
    errors[key] ? `${id(key)}-error` : undefined;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save(editing ? "save" : "publish");
      }}
      className="flex max-w-[860px] flex-col gap-4"
    >
      <section aria-labelledby={id("work-h")} className={card}>
        <h2 id={id("work-h")} className="text-base font-semibold">
          The work
        </h2>
        <fieldset
          className="m-0 flex flex-col gap-1 border-0 p-0"
          disabled={editing}
        >
          <legend className="mb-1 text-sm font-medium">
            Type{editing ? " (can't change once created)" : ""}
          </legend>
          <div className="flex flex-wrap gap-x-6">
            {(
              [
                ["assignment", "Assignment", "The tutor marks it"],
                ["quiz", "Quiz", "Multiple choice, marked automatically"],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <input
                  type="radio"
                  name={id("kind")}
                  className="size-4"
                  checked={form.kind === value}
                  onChange={() => set({ kind: value })}
                />
                <span>
                  <span className="font-medium">{label}</span>{" "}
                  <span className="text-muted-foreground">· {hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("title")} className="text-sm font-medium">
            Title
          </label>
          <input
            id={id("title")}
            value={form.title}
            maxLength={200}
            onChange={(e) => set({ title: e.target.value })}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={described("title")}
            className={field}
            placeholder={
              quiz ? "e.g. HTML basics quiz" : "e.g. Build a landing page"
            }
          />
          <Err id="title" errors={errors} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={id("courseId")} className="text-sm font-medium">
              Course
            </label>
            <select
              id={id("courseId")}
              value={form.courseId}
              disabled={editing}
              onChange={(e) =>
                set({ courseId: e.target.value, sectionId: null })
              }
              aria-invalid={Boolean(errors.courseId)}
              aria-describedby={described("courseId")}
              className={field}
            >
              <option value="">
                {courses.isLoading ? "Loading courses…" : "Choose a course"}
              </option>
              {courses.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <Err id="courseId" errors={errors} />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={id("sectionId")} className="text-sm font-medium">
              Week (optional)
            </label>
            <select
              id={id("sectionId")}
              value={form.sectionId ?? ""}
              disabled={!form.courseId}
              onChange={(e) => set({ sectionId: e.target.value || null })}
              className={`${field} disabled:opacity-60`}
            >
              <option value="">
                {!form.courseId
                  ? "Choose a course first"
                  : curriculum.isLoading
                    ? "Loading weeks…"
                    : "Not tied to a week"}
              </option>
              {weeks.map((w, i) => (
                <option key={w.id} value={w.id}>
                  Week {i + 1}:{" "}
                  {w.title.replace(/^week\s*\d+\s*[:\-–]\s*/i, "")}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={id("dueDate")} className="text-sm font-medium">
              Due date (optional)
            </label>
            <input
              id={id("dueDate")}
              type="date"
              value={form.dueDate ?? ""}
              onChange={(e) => set({ dueDate: e.target.value || null })}
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={described("dueDate")}
              className={field}
            />
            <Err id="dueDate" errors={errors} />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={id("dueTime")} className="text-sm font-medium">
              Due time (WAT)
            </label>
            <input
              id={id("dueTime")}
              type="time"
              value={form.dueTime ?? ""}
              onChange={(e) => set({ dueTime: e.target.value || null })}
              className={field}
            />
          </div>
          {!quiz ? (
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor={id("maxMarks")} className="text-sm font-medium">
                Marked out of
              </label>
              <input
                id={id("maxMarks")}
                type="number"
                inputMode="numeric"
                min={1}
                max={1000}
                value={Number.isFinite(form.maxMarks) ? form.maxMarks : ""}
                onChange={(e) => set({ maxMarks: e.target.valueAsNumber })}
                aria-invalid={Boolean(errors.maxMarks)}
                aria-describedby={described("maxMarks")}
                className={field}
              />
              <Err id="maxMarks" errors={errors} />
            </div>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={id("passMark")} className="text-sm font-medium">
              Pass mark{quiz ? ` (of ${form.questions.length})` : ""}
            </label>
            <input
              id={id("passMark")}
              type="number"
              inputMode="numeric"
              min={0}
              value={Number.isFinite(form.passMark) ? form.passMark : ""}
              onChange={(e) => {
                setPassTouched(true);
                setForm((f) => ({ ...f, passMark: e.target.valueAsNumber }));
                clearError("passMark");
              }}
              aria-invalid={Boolean(errors.passMark)}
              aria-describedby={
                errors.passMark
                  ? `${id("passMark")}-error`
                  : `${id("passMark")}-hint`
              }
              className={field}
            />
            {errors.passMark ? (
              <Err id="passMark" errors={errors} />
            ) : (
              <p
                id={`${id("passMark")}-hint`}
                className="text-muted-foreground text-xs"
              >
                Passing counts toward the certificate.
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("instructions")} className="text-sm font-medium">
            Instructions
          </label>
          <textarea
            id={id("instructions")}
            rows={6}
            value={form.instructions}
            maxLength={20000}
            onChange={(e) => set({ instructions: e.target.value })}
            className={area}
            placeholder="What to build or answer, and what you will look for when marking."
          />
        </div>
        {!quiz ? (
          <fieldset
            className="m-0 flex flex-col gap-1 border-0 p-0"
            aria-describedby={described("acceptsLink")}
          >
            <legend className="mb-1 text-sm font-medium">
              Students can hand in
            </legend>
            <div className="flex flex-wrap gap-x-6">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  id={id("acceptsLink")}
                  type="checkbox"
                  className="size-4"
                  checked={form.acceptsLink}
                  onChange={(e) => set({ acceptsLink: e.target.checked })}
                />
                A link (GitHub, Figma, Google Drive…)
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={form.acceptsText}
                  onChange={(e) =>
                    set({
                      acceptsText: e.target.checked,
                      acceptsLink: form.acceptsLink,
                    })
                  }
                />
                Text typed in the page
              </label>
            </div>
            <Err id="acceptsLink" errors={errors} />
          </fieldset>
        ) : null}
      </section>

      {quiz ? (
        <section aria-labelledby={id("quiz-h")} className={card}>
          <div className="flex flex-col gap-1">
            <h2 id={id("quiz-h")} className="text-base font-semibold">
              Questions
            </h2>
            <p className="text-muted-foreground text-sm">
              {taken
                ? "Students have taken this quiz, so its questions can't change. Make a new quiz instead."
                : "Quizzes are marked automatically: pick the correct answer for each question. Students see the answers after they finish."}
            </p>
          </div>
          <fieldset
            disabled={taken}
            className="m-0 flex flex-col gap-4 border-0 p-0"
          >
            {form.questions.map((q, i) => (
              <fieldset
                key={i}
                className="m-0 flex flex-col gap-3 rounded-md border p-4"
              >
                <legend className="px-1 text-sm font-semibold">
                  Question {i + 1}
                </legend>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id(`q${i}-text`)} className="sr-only">
                    Question {i + 1}
                  </label>
                  <textarea
                    id={id(`q${i}-text`)}
                    rows={2}
                    value={q.text}
                    maxLength={1000}
                    onChange={(e) => {
                      setQuestion(i, { text: e.target.value });
                      clearError(`q${i}-text`);
                    }}
                    aria-invalid={Boolean(errors[`q${i}-text`])}
                    aria-describedby={described(`q${i}-text`)}
                    className={area}
                    placeholder="Write the question"
                  />
                  <Err id={`q${i}-text`} errors={errors} />
                </div>
                <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                  <legend className="text-muted-foreground mb-1 text-xs">
                    Answers. Select the correct one.
                  </legend>
                  {q.options.map((o, j) => (
                    <div key={j} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={id(`q${i}-correct`)}
                          className="size-5 shrink-0"
                          checked={q.correctIndex === j}
                          onChange={() => setQuestion(i, { correctIndex: j })}
                          aria-label={`Answer ${String.fromCharCode(65 + j)} is correct`}
                        />
                        <label htmlFor={id(`q${i}-o${j}`)} className="sr-only">
                          Answer {String.fromCharCode(65 + j)} for question{" "}
                          {i + 1}
                        </label>
                        <input
                          id={id(`q${i}-o${j}`)}
                          value={o}
                          maxLength={300}
                          onChange={(e) => {
                            setQuestion(i, {
                              options: q.options.map((x, k) =>
                                k === j ? e.target.value : x,
                              ),
                            });
                            clearError(`q${i}-o${j}`);
                          }}
                          aria-invalid={Boolean(errors[`q${i}-o${j}`])}
                          aria-describedby={described(`q${i}-o${j}`)}
                          className={field}
                          placeholder={`Answer ${String.fromCharCode(65 + j)}`}
                        />
                        <button
                          type="button"
                          className={iconBtn}
                          disabled={q.options.length <= 2}
                          aria-label={`Remove answer ${String.fromCharCode(65 + j)} from question ${i + 1}`}
                          onClick={() =>
                            setQuestion(i, {
                              options: q.options.filter((_, k) => k !== j),
                              correctIndex:
                                q.correctIndex === j
                                  ? 0
                                  : q.correctIndex > j
                                    ? q.correctIndex - 1
                                    : q.correctIndex,
                            })
                          }
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </div>
                      <Err id={`q${i}-o${j}`} errors={errors} />
                    </div>
                  ))}
                  {q.options.length < 6 ? (
                    <button
                      type="button"
                      className="text-primary w-fit text-sm font-semibold hover:underline"
                      onClick={() =>
                        setQuestion(i, { options: [...q.options, ""] })
                      }
                    >
                      Add an answer
                    </button>
                  ) : null}
                </fieldset>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={i === 0}
                    aria-label={`Move question ${i + 1} up`}
                    onClick={() => {
                      const qs = [...form.questions];
                      [qs[i - 1], qs[i]] = [qs[i]!, qs[i - 1]!];
                      restructure(qs);
                    }}
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={i === form.questions.length - 1}
                    aria-label={`Move question ${i + 1} down`}
                    onClick={() => {
                      const qs = [...form.questions];
                      [qs[i + 1], qs[i]] = [qs[i]!, qs[i + 1]!];
                      restructure(qs);
                    }}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={`${secondaryBtn} h-9 text-red-700`}
                    disabled={form.questions.length <= 1}
                    onClick={() =>
                      restructure(form.questions.filter((_, k) => k !== i))
                    }
                  >
                    <Trash2 className="size-4" aria-hidden /> Remove question{" "}
                    {i + 1}
                  </button>
                </div>
              </fieldset>
            ))}
            <div>
              <button
                id={id("q-add")}
                type="button"
                className={secondaryBtn}
                onClick={() => {
                  set({ questions: [...form.questions, blankQuestion()] });
                  clearError("q-add");
                }}
                aria-describedby={described("q-add")}
              >
                <Plus className="size-4" aria-hidden /> Add a question
              </button>
              <Err id="q-add" errors={errors} />
            </div>
          </fieldset>
        </section>
      ) : null}

      {failure ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {failure}
        </p>
      ) : null}

      <section className={card} aria-label="Save">
        {editing ? (
          <>
            <p className="text-muted-foreground text-sm">
              {initial!.published
                ? "Students can see this."
                : "This is a draft. Students can't see it yet."}{" "}
              They aren&apos;t emailed either way.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={pending} className={primaryBtn}>
                {update.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}{" "}
                Save changes
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={togglePublished}
                className={secondaryBtn}
              >
                {initial!.published
                  ? "Hide from students"
                  : "Publish to students"}
              </button>
              {confirmDelete ? (
                <span
                  role="alertdialog"
                  aria-label="Delete this?"
                  className="flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
                >
                  Delete it
                  {initial!.counts.handedIn
                    ? ` and hide ${initial!.counts.handedIn} handed-in ${initial!.counts.handedIn === 1 ? "piece" : "pieces"} of work`
                    : ""}
                  ?
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-md bg-red-700 px-3 font-semibold text-white"
                    disabled={remove.isPending}
                    onClick={async () => {
                      try {
                        await remove.mutateAsync(initial!.id);
                        toast.success("Deleted.");
                        router.push("/assignments?tab=all");
                      } catch (err) {
                        setFailure(apiError(err));
                      }
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className={`${secondaryBtn} h-9 bg-white`}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Keep it
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className={`${secondaryBtn} border-red-300 text-red-700`}
                >
                  Delete
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-muted-foreground text-sm">
              Students see it on their Home and Assignments pages as soon as you
              publish. They aren&apos;t emailed.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={pending} className={primaryBtn}>
                {create.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}{" "}
                Publish to students
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void save("draft")}
                className={secondaryBtn}
              >
                Save as a draft
              </button>
              <button
                type="button"
                onClick={() => router.push("/assignments?tab=all")}
                className={secondaryBtn}
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </section>
    </form>
  );
}
