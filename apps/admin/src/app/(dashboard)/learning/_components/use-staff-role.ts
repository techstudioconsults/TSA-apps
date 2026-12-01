"use client";

import { useCurrentUser } from "@/services/auth/auth.mutations";

/** Role names as the API sends them. */
export const ROLES = {
  superAdmin: "SUPER ADMIN",
  admin: "ADMINISTRATION",
  tutor: "TUTOR",
} as const;

/**
 * Who may open which pages. Tutors can open the learning pages, but the API
 * only lets them work on the courses assigned to them on the Staff page.
 */
export function useStaffRole() {
  const { data, isError } = useCurrentUser();
  const role = data?.data?.role;
  const isAdmin = role === ROLES.superAdmin || role === ROLES.admin;
  return {
    role,
    // "No user yet" must read as loading, on the server too, or the first
    // client render differs from the server HTML (React error #418)
    isLoading: !data && !isError,
    canManageContent: isAdmin || role === ROLES.tutor,
    canManageEnrolments: isAdmin,
  };
}
