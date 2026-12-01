"use client";

import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  ChevronDown,
  Home,
  LogOut,
  MessageCircle,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supportLink } from "@/lib/config";
import { tokenManager } from "@/lib/http/token-manager";
import { courseHref } from "@/lib/weeks";
import { useCurrentUser } from "@/services/auth/auth.queries";
import { usePrimaryCourse } from "@/services/learn/learn.queries";
import { BrandMark } from "./brand-mark";

function initials(first?: string, last?: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?";
}

/** Main sections. The Course link goes to the student's own course (Home if we don't know it yet). */
function useSections() {
  const pathname = usePathname();
  const { primary } = usePrimaryCourse();
  return [
    { label: "Home", href: "/", icon: Home, current: pathname === "/" },
    {
      label: "Course",
      href: primary ? courseHref(primary.course) : "/",
      icon: BookOpen,
      current:
        pathname.startsWith("/courses") ||
        pathname.startsWith("/lectures") ||
        pathname.startsWith("/start"),
    },
    {
      label: "Assignments",
      href: "/assignments",
      icon: ClipboardList,
      current: pathname.startsWith("/assignments"),
    },
    {
      label: "Schedule",
      href: "/schedule",
      icon: CalendarDays,
      current: pathname === "/schedule",
    },
  ];
}

function useLogout() {
  const router = useRouter();
  const client = useQueryClient();
  return () => {
    tokenManager.logout();
    client.clear();
    router.replace("/login");
  };
}

export function SiteHeader() {
  const { data: user } = useCurrentUser();
  const sections = useSections();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !menuRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item =
    "text-ink hover:bg-surface-sunken flex h-11 w-full items-center gap-2 rounded-md px-3 text-left text-[15px] no-underline";

  return (
    <header className="border-line border-b bg-white">
      <div className="mx-auto flex min-h-16 max-w-[1240px] items-center gap-4 px-4 py-2 sm:gap-8 sm:px-6">
        <BrandMark />
        <nav aria-label="Main" className="hidden flex-1 gap-1 lg:flex">
          {sections.map((section) => (
            <Link
              key={section.label}
              href={section.href}
              aria-current={section.current ? "page" : undefined}
              className={`rounded-md px-3.5 py-2.5 text-[15px] font-semibold no-underline ${section.current ? "bg-action-soft text-action" : "text-ink"}`}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <div ref={menuRef} className="relative ml-auto">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={
              user
                ? `Account menu for ${user.firstName} ${user.lastName}`
                : "Account menu"
            }
            onClick={() => setOpen((v) => !v)}
            className="text-ink flex h-11 items-center gap-2.5 rounded-md px-2 text-[15px] font-medium"
          >
            <span
              className="bg-navy flex size-9 items-center justify-center rounded-full text-[13px] font-semibold text-white"
              aria-hidden
            >
              {initials(user?.firstName, user?.lastName)}
            </span>
            <span className="hidden max-w-[180px] truncate sm:inline">
              {user ? `${user.firstName} ${user.lastName}` : "Account"}
            </span>
            <ChevronDown
              className="text-ink-muted size-4"
              strokeWidth={1.5}
              aria-hidden
            />
          </button>
          {open ? (
            <div
              role="menu"
              className="border-line absolute right-0 z-30 mt-2 w-60 rounded-[10px] border bg-white p-1 shadow-lg"
            >
              {user ? (
                <p className="text-ink-muted m-0 truncate px-3 py-2 text-[13px]">
                  {user.email}
                </p>
              ) : null}
              <Link
                role="menuitem"
                href="/account"
                className={item}
                onClick={() => setOpen(false)}
              >
                <UserRound className="size-4" strokeWidth={1.5} aria-hidden />{" "}
                Account
              </Link>
              <a
                role="menuitem"
                href={supportLink(
                  "Hello Tech Studio Academy, I need help with the learning site.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={item}
              >
                <MessageCircle
                  className="size-4"
                  strokeWidth={1.5}
                  aria-hidden
                />{" "}
                Help on WhatsApp
              </a>
              <button
                role="menuitem"
                type="button"
                onClick={logout}
                className={item}
              >
                <LogOut className="size-4" strokeWidth={1.5} aria-hidden /> Log
                out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Bottom tabs on phones and tablets; the header carries the same links from 1024px. */
export function TabBar() {
  const sections = useSections();
  const pathname = usePathname();
  const tabs = [
    ...sections,
    {
      label: "Account",
      href: "/account",
      icon: UserRound,
      current: pathname === "/account",
    },
  ];
  return (
    <nav
      aria-label="Sections"
      className="border-line fixed inset-x-0 bottom-0 z-20 flex border-t bg-white px-1 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] lg:hidden"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={tab.current ? "page" : undefined}
            className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs no-underline ${tab.current ? "text-action font-semibold" : "text-ink-muted font-medium"}`}
          >
            <Icon className="size-5" strokeWidth={1.5} aria-hidden />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export { useLogout };
