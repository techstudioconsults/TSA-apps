"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  Home,
  KeyRound,
  Megaphone,
  PlaySquare,
  Sheet,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@workspace/ui/components";
import { Logo } from "@workspace/ui/lib";
import { cn } from "@workspace/ui/lib/utils";

interface Item {
  name: string;
  url: string;
  icon: LucideIcon;
  // Other pages that count as this item (e.g. the lecture editor under My courses)
  also?: string[];
}

interface Group {
  label?: string;
  items: Item[];
}

/** The menu for each kind of staff. Tutors only see what the API lets them open. */
export function staffMenu(role: {
  isAdmin: boolean;
  isTutor: boolean;
}): Group[] {
  if (role.isAdmin) {
    return [
      { items: [{ name: "Today", url: "/", icon: Home }] },
      {
        label: "People",
        items: [
          { name: "Students", url: "/students", icon: Users },
          { name: "Staff", url: "/staff", icon: UserCog },
        ],
      },
      {
        label: "Teaching",
        items: [
          { name: "Programmes", url: "/courses", icon: BookOpen },
          { name: "Course content", url: "/learning", icon: PlaySquare },
          { name: "Cohorts", url: "/classes", icon: GraduationCap },
          { name: "Live classes", url: "/live-classes", icon: CalendarRange },
          { name: "Assignments", url: "/assignments", icon: ClipboardCheck },
          { name: "Course access", url: "/enrolments", icon: KeyRound },
        ],
      },
      {
        label: "Marketing",
        items: [
          {
            name: "Campaigns and leads",
            url: "/market-cycle",
            icon: Megaphone,
          },
          { name: "Sheets", url: "/sheets", icon: Sheet },
        ],
      },
    ];
  }
  if (role.isTutor) {
    return [
      {
        items: [
          { name: "Today", url: "/", icon: Home },
          {
            name: "My courses",
            url: "/my-courses",
            icon: BookOpen,
            also: ["/learning"],
          },
          { name: "My students", url: "/my-students", icon: Users },
          { name: "Assignments", url: "/assignments", icon: ClipboardCheck },
          { name: "Live classes", url: "/live-classes", icon: CalendarRange },
        ],
      },
    ];
  }
  // Role not known yet: show nothing that might be forbidden
  return [{ items: [{ name: "Today", url: "/", icon: CalendarRange }] }];
}

function isCurrent(pathname: string, url: string) {
  if (url === "/") return pathname === "/";
  return pathname === url || pathname.startsWith(`${url}/`);
}

export function StaffSidebar({
  groups,
  className,
}: {
  groups: Group[];
  className?: string;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon" className={className}>
      <SidebarHeader className="px-3 py-4">
        {/* Logo is itself a link to Today */}
        <Logo
          logo="/images/logo-white.png"
          width={120}
          height={37}
          alt="Tech Studio Academy, Today"
        />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          {groups.map((group, index) => (
            <SidebarGroup key={group.label ?? index} className="py-1">
              {group.label ? (
                <SidebarGroupLabel className="text-xs font-semibold text-white/70">
                  {group.label}
                </SidebarGroupLabel>
              ) : null}
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const current = [item.url, ...(item.also ?? [])].some((url) =>
                    isCurrent(pathname, url),
                  );
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        className={cn(
                          "h-11 px-3 text-[15px] text-white hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white",
                          current &&
                            "bg-mid-blue font-semibold text-white hover:bg-mid-blue",
                        )}
                      >
                        <Link
                          href={item.url}
                          aria-current={current ? "page" : undefined}
                          onClick={() => isMobile && setOpenMobile(false)}
                        >
                          <Icon className="size-5 shrink-0" aria-hidden />
                          <span>{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
