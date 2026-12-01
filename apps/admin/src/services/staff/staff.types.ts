export type StaffRole =
  | "SUPER ADMIN"
  | "ADMINISTRATION"
  | "TUTOR"
  | "PRODUCT"
  | "MARKETING"
  | "PARKING_ADMIN";

export interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  passwordSet: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  courses: { id: string; title: string }[];
}

export interface NewStaff {
  firstName: string;
  lastName: string;
  email: string;
  role: "ADMINISTRATION" | "TUTOR";
  courseIds: string[];
}

export interface AddStaffResult {
  staff: StaffMember;
  inviteSent: boolean;
}
