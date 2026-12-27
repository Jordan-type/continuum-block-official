"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useState, useRef } from "react";
import { SearchIcon } from "lucide-react";
import { SignedIn, SignedOut, UserButton, useUser } from "@clerk/nextjs";
import { dark } from "@clerk/themes";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { hasRole, rolesFromMetadata } from "@/lib/roles";

const NonDashboardNavbar = () => {
  const { user } = useUser();
  const pathname = usePathname();
  const isTeacher = hasRole(rolesFromMetadata(user?.publicMetadata), "teacher");
  const dashboardHref = isTeacher ? "/teacher/students" : "/user/dashboard";
  const [searchQuery, setSearchQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false); // Track input focus
  const inputRef = useRef<HTMLInputElement>(null); // Ref to the input

  // Handle search navigation on Enter key press or click
  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      e.preventDefault(); // Prevent default form submission (if any)
      window.location.href = `/search?query=${encodeURIComponent(searchQuery.trim())}`; // Use window.location.href for simplicity
      setSearchQuery(""); // Clear the input after navigation
    } else if (e.key === "Enter" && !searchQuery.trim()) {
      window.location.href = "/search"; // Navigate to search page if query is empty
    }
  };

  return (
    <nav className="nondashboard-navbar">
      <div className="nondashboard-navbar__container">
        {/* Brand + search + Nav links */}
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 nondashboard-navbar__brand"
            scroll={false}
          >
            <Image
              src="/continuum-block-logo.jpeg"
              alt=""
              width={28}
              height={28}
              className="rounded-md"
            />
            Continuum Block
          </Link>

          {/* Search bar */}
            <div className="relative group">
            <div
              className={cn(
                "flex items-center w-[320px] lg:w-[420px] space-x-2 rounded-lg border border-gray-700 px-3 py-1.5",
                "bg-customgreys-primarybg hover:bg-customgreys-darkerGrey transition-all duration-300",
                "focus-within:ring-1 focus-within:ring-primary-700"
              )}
              >
                <SearchIcon className="h-3.5 w-3.5 text-customgreys-dirtyGrey group-hover:text-white-50 transition-all duration-300 flex-shrink-0" />
                <Input
                  ref={inputRef} 
                  type="search"
                  placeholder="Search courses, bootcamps..."
                  className="w-full border-0 h-8 font-semibold text-customgreys-dirtyGrey group-hover:text-white-50 focus:outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearch}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                />
              </div>
              {isFocused && (
                <div className="absolute left-0 mt-1 text-xs text-customgreys-dirtyGrey">
                  Press Enter to search
                </div>
              )}
            </div>
           {/* Nav links */}
          <div className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {[
              { href: "/search", label: "Courses" },
              { href: "/bootcamps", label: "Bootcamps" },
              { href: "/instructors", label: "Instructors" },
              { href: "/#about", label: "About" },
              { href: "/faq", label: "FAQ" },
            ].map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  scroll={false}
                  className={cn(
                    "transition-colors duration-200",
                    isActive
                      ? "text-primary-400"
                      : "text-customgreys-dirtyGrey hover:text-white-50"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <SignedIn>
              <Link
                href={dashboardHref}
                scroll={false}
                className={cn(
                  "transition-colors duration-200",
                  pathname.startsWith(dashboardHref)
                    ? "text-primary-400"
                    : "text-customgreys-dirtyGrey hover:text-white-50"
                )}
              >
                Dashboard
              </Link>
            </SignedIn>
          </div>
        </div>
        <div className="nondashboard-navbar__actions">
          <SignedIn>
            <UserButton
              appearance={{
                baseTheme: dark,
                elements: {
                  userButtonOuterIdentifier: "text-customgreys-dirtyGrey",
                  userButtonBox: "scale-90 sm:scale-100",
                },
              }}
              showName={true}
              userProfileMode="navigation"
              userProfileUrl={
                isTeacher ? "/teacher/profile" : "/user/profile"
              }
            />
          </SignedIn>
          <SignedOut>
            <Link
              href="/signin"
              className="nondashboard-navbar__auth-button--login"
              scroll={false}
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="nondashboard-navbar__auth-button--signup"
              scroll={false}
            >
              Register
            </Link>
          </SignedOut>
        </div>
      </div>
    </nav>
  );
};

export default NonDashboardNavbar;
