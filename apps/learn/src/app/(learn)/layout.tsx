"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { tokenManager } from "@/lib/http/token-manager";
import { useCurrentUser } from "@/services/auth/auth.queries";
import { STUDENT_ROLE } from "@/services/auth/auth.service";
import { TabBar } from "@/components/site-header";

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const { data: user } = useCurrentUser();
  const pathname = usePathname();
  // Lectures keep the whole phone screen for the video and the week's list
  const showTabs = !pathname.startsWith("/lectures");

  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      router.replace(
        `/login?redirect=${encodeURIComponent(window.location.pathname)}`,
      );
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    // Staff accounts belong on the dashboard; their token would get 403s everywhere here
    if (user && user.role !== STUDENT_ROLE) {
      tokenManager.logout();
      router.replace("/login");
    }
  }, [user, router]);

  if (!ready) return null;
  return (
    <div
      className={`bg-surface-sunken min-h-screen ${showTabs ? "pb-20 lg:pb-0" : ""}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      {children}
      {showTabs ? <TabBar /> : null}
    </div>
  );
}
