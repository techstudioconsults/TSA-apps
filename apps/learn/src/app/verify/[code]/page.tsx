"use client";

import { CheckCircle2, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { BrandMark } from "@/components/brand-mark";
import { Notice } from "@/components/notice";
import { LoadingBlock } from "@/components/page-state";
import { isNotFound } from "@/lib/http/http";
import { queryKeys } from "@/lib/react-query/query-keys";
import { learnService } from "@/services/learn/learn.service";

const longDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });

/**
 * Public: anyone with a certificate number can check it here (employers, for example).
 * The same page is the printable certificate; Print hides everything but the certificate.
 */
export default function VerifyCertificatePage() {
  const { code } = useParams<{ code: string }>();
  const cert = useQuery({
    queryKey: queryKeys.verify(code),
    queryFn: () => learnService.verifyCertificate(code),
  });
  // The address to print on the certificate, from wherever this site is served
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const c = cert.data;

  return (
    <div className="bg-surface-sunken flex min-h-screen flex-col print:bg-white">
      <header className="border-line flex h-16 items-center border-b bg-white px-4 sm:px-6 print:hidden">
        <BrandMark />
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-8 sm:px-6 print:p-0"
      >
        {cert.isLoading ? (
          <LoadingBlock label="Checking the certificate" />
        ) : !c ? (
          <div className="flex flex-col gap-3">
            <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
              Certificate check
            </h1>
            {isNotFound(cert.error) ? (
              <Notice tone="danger" title="We couldn't find that certificate">
                Check the number, which looks like TSA-7K4Q-9M2X. If it was
                copied by hand, letters like O and I are never used.
              </Notice>
            ) : (
              <Notice tone="danger" title="We couldn't check it right now">
                Try again in a moment.
              </Notice>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
              <p
                className="text-ok m-0 flex items-center gap-2 text-[15px] font-semibold"
                role="status"
              >
                <CheckCircle2
                  className="size-5"
                  strokeWidth={1.5}
                  aria-hidden
                />{" "}
                This certificate is genuine.
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-action inline-flex min-h-12 items-center gap-2 rounded-md px-5 text-[15px] font-semibold text-white"
              >
                <Printer className="size-5" strokeWidth={1.5} aria-hidden />{" "}
                Print or save as PDF
              </button>
            </div>
            <article
              aria-label="Certificate"
              className="border-navy relative flex aspect-[1.414] w-full flex-col items-center justify-center gap-4 border-[10px] border-double bg-white px-6 py-8 text-center sm:gap-6 sm:px-12 print:aspect-auto print:h-[180mm] print:border-[8px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static logo */}
              <img
                src="/brand/tsa-logo-dark.png"
                alt="Tech Studio Academy"
                width={154}
                height={60}
                className="h-10 w-auto sm:h-14"
              />
              <p className="text-ink-muted m-0 text-[12px] font-semibold tracking-[0.2em] uppercase sm:text-sm">
                Certificate of completion
              </p>
              <h1 className="font-display m-0 text-[26px] leading-tight font-bold [overflow-wrap:anywhere] sm:text-5xl">
                {c.name}
              </h1>
              <p className="m-0 max-w-[560px] text-[15px] leading-6 sm:text-lg">
                has completed <span className="font-semibold">{c.course}</span>{" "}
                at {c.issuer}.
              </p>
              <p className="text-ink-muted m-0 text-[13px] sm:text-[15px]">
                Awarded {longDate(c.issuedAt)}
              </p>
              <p className="text-ink-muted m-0 text-[11px] sm:text-[13px] [overflow-wrap:anywhere]">
                Certificate number{" "}
                <span className="text-ink font-semibold tracking-wide">
                  {c.code}
                </span>
                {origin
                  ? ` · check it at ${origin.replace(/^https?:\/\//, "")}/verify/${c.code}`
                  : ""}
              </p>
            </article>
            <p className="text-ink-muted m-0 text-[13px] print:hidden">
              Tip: in the print window, choose landscape and turn off headers
              and footers.{" "}
              <Link
                href="/account"
                className="text-action font-semibold no-underline"
              >
                Back to your account
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
