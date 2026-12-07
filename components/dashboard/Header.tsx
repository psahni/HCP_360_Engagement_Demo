"use client";

import { useEffect, useRef, useState } from "react";
import {
  BellIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  SearchIcon,
} from "@/components/icons";
import type {
  DemoNotification,
  DemoUserProfile,
  DemoUserRoleId,
  WorkspaceViewId,
} from "@/types/inquiry";

interface HeaderContextOverride {
  title: string;
  subtitle: string;
  hideSearch?: boolean;
}

interface HeaderProps {
  activeView: WorkspaceViewId;
  contextOverride?: HeaderContextOverride;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  notifications: DemoNotification[];
  onMarkAllRead: () => void;
  onSelectNotification: (notification: DemoNotification) => void;
  activeUser: DemoUserProfile;
  userProfiles: readonly DemoUserProfile[];
  onSelectUserRole: (roleId: DemoUserRoleId) => void;
}

const VIEW_HEADER_META: Record<
  WorkspaceViewId,
  { title: string; subtitle: string; searchPlaceholder: string }
> = {
  dashboard: {
    title: "MedConnect AI Dashboard",
    subtitle:
      "Overview of Medical Inquiry Handling, HCP 360° Profiles, and Engagement Coordination.",
    searchPlaceholder: "Search HCP, Inquiry ID, product, or topic...",
  },
  "medical-inquiries": {
    title: "Medical Inquiries",
    subtitle:
      "Log, filter, and inspect HCP medical inquiries with simulated AI triage and approved-content validation.",
    searchPlaceholder: "Search HCP, Inquiry ID, product, or country...",
  },
  "review-queue": {
    title: "Medical Affairs Review Queue",
    subtitle:
      "Inspect simulated AI assessments, verify approved evidence, and record human review decisions.",
    searchPlaceholder: "Search queue by HCP, ID, or topic...",
  },
  "content-library": {
    title: "Approved Content Library",
    subtitle:
      "Read-only synthetic reference catalogue showing approved, pending, draft, and expired documents.",
    searchPlaceholder: "Search DOC ID, title, product, or country...",
  },
  "hcp-directory": {
    title: "HCP 360° Directory",
    subtitle:
      "Unified Healthcare Professional profiles, medical inquiry history, and multi-channel interactions.",
    searchPlaceholder: "Search HCP name, ID, specialty, or hospital...",
  },
  "engagement-coordination": {
    title: "Engagement Coordination",
    subtitle:
      "Coordinate multi-channel HCP outreach, detect overlapping contacts, and govern AI-assisted next actions.",
    searchPlaceholder: "Search HCP, ID, product, or topic...",
  },
  "audit-trail": {
    title: "Compliance Audit Trail",
    subtitle:
      "Append-only prototype/session history of intake, simulated AI processing, coordination, and human decisions.",
    searchPlaceholder: "Search audit log by ID, HCP, actor, or event...",
  },
};

export function Header({
  activeView,
  contextOverride,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  notifications,
  onMarkAllRead,
  onSelectNotification,
  activeUser,
  userProfiles,
  onSelectUserRole,
}: HeaderProps) {
  const headerMeta = VIEW_HEADER_META[activeView];
  const displayTitle = contextOverride?.title ?? headerMeta.title;
  const displaySubtitle = contextOverride?.subtitle ?? headerMeta.subtitle;
  const showSearch = !contextOverride?.hideSearch;
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const roleContainerRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!notifOpen && !roleMenuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        notifOpen &&
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
      if (
        roleMenuOpen &&
        roleContainerRef.current &&
        !roleContainerRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotifOpen(false);
        setRoleMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen, roleMenuOpen]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Left: mobile menu trigger + page title */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="mt-0.5 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          >
            <MenuIcon className="h-4.5 w-4.5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                {displayTitle}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-amber-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                DEMO &middot; SYNTHETIC DATA
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {displaySubtitle}
            </p>
          </div>
        </div>

        {/* Right: search + notifications + reviewer profile */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search input (shown on list views) */}
          {showSearch && (
            <div className="relative flex-1 sm:w-64 sm:flex-none lg:w-72">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={headerMeta.searchPlaceholder}
                aria-label={headerMeta.searchPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Notification bell + dropdown */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <BellIcon className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <ul className="divide-y divide-slate-100">
                  {notifications.map((item) => (
                    <li
                      key={item.id}
                      className={item.unread ? "bg-blue-50/35" : "bg-white"}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNotification(item);
                          setNotifOpen(false);
                        }}
                        className="w-full px-4 py-3 text-left text-xs transition-colors hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-slate-900">
                            {item.title}
                          </p>
                          {item.unread && (
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                          )}
                        </div>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {item.detail}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.timestamp} &middot; Open record
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="hidden h-6 w-px bg-slate-200 sm:block" />

          {/* Reviewer profile & simulated role switcher */}
          <div className="relative" ref={roleContainerRef}>
            <button
              type="button"
              onClick={() => {
                setRoleMenuOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-expanded={roleMenuOpen}
              aria-haspopup="true"
              aria-label={`Active demo role: ${activeUser.roleTitle}. Switch simulated role`}
              className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:border-transparent sm:px-1.5"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white sm:h-9 sm:w-9">
                {activeUser.initials}
              </div>
              <div className="leading-tight">
                <div className="max-w-[120px] truncate text-xs font-semibold text-slate-900 sm:max-w-none">
                  {activeUser.roleTitle}
                </div>
                <div className="hidden text-[11px] text-slate-500 sm:block">
                  {activeUser.department}
                </div>
              </div>
              <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>

            {roleMenuOpen && (
              <div
                role="region"
                aria-label="Simulated demo user roles"
                className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg"
              >
                <div className="border-b border-slate-100 px-4 py-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Simulated Role (Demo Access)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Demonstration role-based permissions only — not production
                    authentication.
                  </p>
                </div>
                <div className="space-y-0.5 p-1.5">
                  {userProfiles.map((profile) => {
                    const isSelected = profile.id === activeUser.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          onSelectUserRole(profile.id);
                          setRoleMenuOpen(false);
                        }}
                        className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/25 ${
                          isSelected
                            ? "bg-blue-50/80 text-slate-900"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                          {profile.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {profile.roleTitle}
                            </span>
                            {isSelected && (
                              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {profile.department}
                          </p>
                          <p className="mt-1 text-[10px] leading-snug text-slate-600">
                            {profile.permissionSummary}
                          </p>
                          <span
                            className={`mt-1.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              profile.canApproveResponse
                                ? "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200/70"
                                : profile.canProposeCoordination
                                  ? "bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200/70"
                                  : profile.canSubmitInquiry
                                    ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/70"
                                    : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {profile.accessLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
