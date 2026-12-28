"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BookOpen,
  Briefcase,
  ChevronsUpDown,
  History,
  DollarSign,
  LogOut,
  PanelLeft,
  Settings,
  User,
  Users,
  Trophy,
  LayoutDashboard,
  Award,
  ListChecks,
  ClipboardList,
  CalendarDays,
  Video,
  NotebookPen,
  MessageSquare,
  FolderOpen,
  Download,
  CreditCard,
  ShieldCheck,
  Receipt,
} from "lucide-react";
import Loading from "./Loading";
import Image from "next/image";
import { cn } from "@/lib/utils";
import Link from "next/link";
import {
  computeEffectiveRoles,
  defaultHomeFor,
  getViewAsCookie,
  hasRole,
  rolesFromMetadata,
  setViewAsCookie,
} from "@/lib/roles";
import type { Role } from "@/types/type";

const SURFACE_LABELS: Record<Role, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};
const SURFACE_ORDER: Role[] = ["super-admin", "admin", "teacher", "student"];

const AppSidebar = () => {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const pathname = usePathname();
  const { toggleSidebar, state } = useSidebar();

  const isCollapsed = state === "collapsed";

  // The cookie is only readable client-side, so it starts null (matching
  // the server-rendered "no restriction" state) and syncs in on mount.
  const [viewAsCookie, setViewAsCookieState] = useState<string | null>(null);
  useEffect(() => {
    setViewAsCookieState(getViewAsCookie());
  }, []);

  const navSections: Record<"student" | "teacher" | "admin", { label: string; items: any[] }[]> = {
    student: [
      {
        label: "Overview",
        items: [
          { icon: LayoutDashboard, label: "Dashboard", href: "/user/dashboard" },
          { icon: Trophy, label: "Progress", href: "/user/progress" },
          { icon: Award, label: "Certificates", href: "/user/certificates" },
          { icon: ListChecks, label: "Quiz Attempts", href: "/user/quiz-attempts" },
        ],
      },
      {
        label: "Learning",
        items: [
          { icon: BookOpen, label: "Courses", href: "/user/courses" },
          { icon: Briefcase, label: "Bootcamps", href: "/user/bootcamps" },
          { icon: Users, label: "Classes", href: "/user/classes" },
          { icon: CalendarDays, label: "Schedule", href: "/user/schedule" },
          { icon: ClipboardList, label: "Assignments", href: "/user/assignments" },
          { icon: Video, label: "Recordings", href: "/user/recordings" },
          { icon: MessageSquare, label: "Discussions", href: "/user/discussions" },
          { icon: FolderOpen, label: "Resources", href: "/user/resources" },
          { icon: Download, label: "Downloads", href: "/user/downloads" },
          { icon: NotebookPen, label: "Notes", href: "/user/notes" },
        ],
      },
      {
        label: "Account",
        items: [
          { icon: CreditCard, label: "Billing", href: "/user/billing" },
          { icon: User, label: "Profile", href: "/user/profile" },
          { icon: Settings, label: "Settings", href: "/user/settings" },
        ],
      },
    ],
    teacher: [
      {
        label: "Overview",
        items: [
          { icon: LayoutDashboard, label: "Dashboard", href: "/teacher/dashboard" },
          { icon: ListChecks, label: "Quiz Attempts", href: "/teacher/quiz-attempts" },
          { icon: Award, label: "Certificates", href: "/teacher/certificates" },
        ],
      },
      {
        label: "Teaching",
        items: [
          { icon: Users, label: "Students", href: "/teacher/students" },
          { icon: BookOpen, label: "Courses", href: "/teacher/courses" },
          { icon: Briefcase, label: "Bootcamps", href: "/teacher/bootcamps" },
        ],
      },
      {
        label: "Account",
        items: [
          { icon: DollarSign, label: "Billing", href: "/teacher/billing" },
          { icon: User, label: "Profile", href: "/teacher/profile" },
          { icon: Settings, label: "Settings", href: "/teacher/settings" },
        ],
      },
    ],
    admin: [
      {
        label: "Overview",
        items: [
          { icon: LayoutDashboard, label: "Dashboard", href: "/admin/dashboard" },
        ],
      },
      {
        label: "Platform",
        items: [
          { icon: Users, label: "Users", href: "/admin/users" },
          { icon: BookOpen, label: "Courses", href: "/admin/courses" },
          { icon: Briefcase, label: "Bootcamps", href: "/admin/bootcamps" },
          { icon: Receipt, label: "Transactions", href: "/admin/transactions" },
        ],
      },
      {
        label: "Access Control",
        items: [
          { icon: ShieldCheck, label: "Roles & Permissions", href: "/admin/roles" },
          { icon: History, label: "Audit Log", href: "/admin/audit-log" },
        ],
      },
    ],
  };

  if (!isLoaded) return <Loading />;
  if (!user) return <div>User not found</div>;

  const realRoles = rolesFromMetadata(user.publicMetadata);
  // "View as" lets a multi-role account narrow itself to exactly one
  // surface — the middleware and every backend permission check honor this
  // too (see lib/roles.ts / utils/roles.ts), so this isn't cosmetic.
  const effectiveRoles = computeEffectiveRoles(realRoles, viewAsCookie);
  const isRestricted = effectiveRoles.length < realRoles.length;

  // Only offer surfaces the account actually holds — super-admin always
  // implies admin (see lib/roles.ts), so a super-admin sees both as
  // separate choices, while a plain admin only sees "Admin".
  const availableSurfaces = SURFACE_ORDER.filter((role) => hasRole(realRoles, role));

  const switchView = (role: Role | null) => {
    setViewAsCookie(role);
    setViewAsCookieState(role);
    router.push(defaultHomeFor(role ? [role] : realRoles));
    router.refresh();
  };

  // Default (no active downgrade): show the union of every held role's nav
  // sections, so a multi-role account sees everything at once. An active
  // "view as" narrows this to just that one role's section.
  const currentNavSections = (["admin", "teacher", "student"] as const)
    .filter((role) => hasRole(effectiveRoles, role))
    .flatMap((role) => navSections[role].map((section) => ({ ...section, role })));

  return (
    <TooltipProvider delayDuration={100}>
      <Sidebar
        collapsible="icon"
        style={{ height: "100vh" }}
        className="bg-customgreys-primarybg border-none shadow-lg"
      >
        {/* ================= HEADER ================= */}
        <SidebarHeader>
          <SidebarMenu className="app-sidebar__menu">
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                onClick={() => toggleSidebar()}
                className="group hover:bg-customgreys-secondarybg"
              >
                <div className="app-sidebar__logo-container group">
                  <div className="app-sidebar__logo-wrapper">
                    {/* 🔥 LOGO: only show when collapsed */}
                    {isCollapsed && (
                      <Image
                        src="/continuum-block-logo.jpeg"
                        alt="logo"
                        width={25}
                        height={20}
                        className="app-sidebar__logo"
                      />
                    )}

                    {/* 🔥 TEXT: only show when expanded */}
                    {!isCollapsed && (
                      <p className="app-sidebar__title">
                        Continuum Block
                      </p>
                    )}
                  </div>

                  <PanelLeft className="app-sidebar__collapse-icon" />
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {/* 🔥 VIEW AS: only shown when the account actually holds more
                than one surface — nothing to switch between otherwise. */}
            {!isCollapsed && availableSurfaces.length > 1 && (
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton className="app-sidebar__nav-button text-customgreys-dirtyGrey">
                      <ShieldCheck className="size-[18px] shrink-0" />
                      <span className="app-sidebar__nav-text truncate">
                        {isRestricted
                          ? `Viewing as ${SURFACE_LABELS[effectiveRoles[0]]}`
                          : `${SURFACE_LABELS[availableSurfaces[0]]} (all roles)`}
                      </span>
                      <ChevronsUpDown className="ml-auto size-3.5 shrink-0" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56">
                    <DropdownMenuItem onClick={() => switchView(null)} disabled={!isRestricted}>
                      All roles (default)
                    </DropdownMenuItem>
                    {availableSurfaces.map((role) => (
                      <DropdownMenuItem
                        key={role}
                        onClick={() => switchView(role)}
                        disabled={isRestricted && effectiveRoles[0] === role}
                      >
                        View as {SURFACE_LABELS[role]}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarHeader>

        {/* ================= CONTENT ================= */}
        <SidebarContent>
          {currentNavSections.map((section) => (
            <SidebarMenu key={`${section.role}-${section.label}`} className="app-sidebar__nav-menu">
              {!isCollapsed && (
                <p className="app-sidebar__nav-section-label">{section.label}</p>
              )}
              {section.items.map((link) => {
                const isActive = pathname.startsWith(link.href);

                return (
                  <SidebarMenuItem
                    key={link.href}
                    className={cn(
                      "app-sidebar__nav-item",
                      isActive && "bg-customgreys-secondarybg"
                    )}
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <SidebarMenuButton
                          asChild
                          className={cn(
                            "app-sidebar__nav-button",
                            !isActive && "text-customgreys-dirtyGrey"
                          )}
                        >
                          <Link
                            href={link.href}
                            className="app-sidebar__nav-link"
                            scroll={false}
                          >
                            <link.icon
                              className={cn(
                                "size-[18px] shrink-0",
                                isActive ? "text-white-50" : "text-customgreys-dirtyGrey"
                              )}
                            />

                            {/* 🔥 TEXT hidden when collapsed */}
                            {!isCollapsed && (
                              <span
                                className={cn(
                                  "app-sidebar__nav-text",
                                  isActive
                                    ? "text-white-50"
                                    : "text-gray-500"
                                )}
                              >
                                {link.label}
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </TooltipTrigger>

                      {/* 🔥 TOOLTIP only when collapsed */}
                      {isCollapsed && (
                        <TooltipContent side="right">
                          {link.label}
                        </TooltipContent>
                      )}
                    </Tooltip>

                    {isActive && (
                      <div className="app-sidebar__active-indicator" />
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          ))}
        </SidebarContent>

        {/* ================= FOOTER ================= */}
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild>
                    <button
                      onClick={() => signOut()}
                      className="app-sidebar__signout"
                    >
                      <LogOut className="mr-2 h-6 w-6" />

                      {!isCollapsed && <span>Sign out</span>}
                    </button>
                  </SidebarMenuButton>
                </TooltipTrigger>

                {isCollapsed && (
                  <TooltipContent side="right">
                    Sign out
                  </TooltipContent>
                )}
              </Tooltip>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
    </TooltipProvider>
  );
};

export default AppSidebar;