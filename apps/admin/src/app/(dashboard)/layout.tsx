"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/shared/top-bar";
import { ActiveTargetProvider } from "@/context/active-target";
import { useCurrentUser } from "@/services/auth/auth.mutations";
import { tokenManager } from "@/lib/http/token-manager";
import { SidebarInset, SidebarProvider } from "@workspace/ui/components";
import { Wrapper } from "@workspace/ui/lib";
import { StaffSidebar, staffMenu } from "@/components/shared/staff-sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    if (!tokenManager.isAuthenticated()) {
      router.replace("/login");
    }
  }, [router]);
  const { data: currentUser, isLoading } = useCurrentUser();
  // Learning pages only for roles the API allows (a 403 logs people out)
  const role = currentUser?.data?.role;
  const canManageEnrolments =
    role === "SUPER ADMIN" || role === "ADMINISTRATION";
  return (
    // The staff console is designed from 1024px with the menu always shown
    <SidebarProvider mobileBreakpoint={1024}>
      <StaffSidebar
        className="z-[999] bg-primary text-white"
        groups={staffMenu({
          isAdmin: canManageEnrolments,
          isTutor: role === "TUTOR",
        })}
      />
      <SidebarInset className="dark:bg-background min-w-0 bg-[#F8F8F9]">
        <ActiveTargetProvider>
          <TopBar
            adminName={`${currentUser?.data.lastName} ${currentUser?.data.firstName}`}
            adminRole={currentUser?.data.role}
            adminEmail={`${currentUser?.data.email}`}
            notifications={[]}
            isLoading={isLoading}
          />
          <Suspense fallback={<div>Loading dashboard...</div>}>
            <Wrapper className="w-full min-w-0 !py-6 !px-4 2xl:min-w-[1440px] lg:!py-10 !my-0">
              {children}
            </Wrapper>
          </Suspense>
        </ActiveTargetProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
