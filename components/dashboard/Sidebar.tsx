"use client";

import { useEffect, type ComponentType, type SVGProps } from "react";
import {
  BookOpenIcon,
  ClipboardCheckIcon,
  CloseIcon,
  CoordinationIcon,
  DashboardIcon,
  HistoryIcon,
  InboxIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";
import type { WorkspaceViewId } from "@/types/inquiry";

export interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  viewId: WorkspaceViewId;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: DashboardIcon, viewId: "dashboard" },
  {
    id: "medical-inquiries",
    label: "Medical Inquiries",
    icon: InboxIcon,
    viewId: "medical-inquiries",
  },
  {
    id: "review-queue",
    label: "Review Queue",
    icon: ClipboardCheckIcon,
    viewId: "review-queue",
  },
  {
    id: "content-library",
    label: "Content Library",
    icon: BookOpenIcon,
    viewId: "content-library",
  },
  {
    id: "hcp-directory",
    label: "HCP Directory",
    icon: UsersIcon,
    viewId: "hcp-directory",
  },
  {
    id: "engagement-coordination",
    label: "Engagement Coordination",
    icon: CoordinationIcon,
    viewId: "engagement-coordination",
  },
  {
    id: "audit-trail",
    label: "Audit Trail",
    icon: HistoryIcon,
    viewId: "audit-trail",
  },
];

interface SidebarProps {
  activeView: WorkspaceViewId;
  inquiriesCount: number;
  contentCount: number;
  coordinationPendingCount: number;
  hcpCount: number;
  reviewQueueCount: number;
  auditCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: WorkspaceViewId) => void;
}

function SidebarContent({
  activeView,
  inquiriesCount,
  contentCount,
  coordinationPendingCount,
  hcpCount,
  reviewQueueCount,
  auditCount,
  onCloseMobile,
  onSelectView,
  showCloseButton,
}: {
  activeView: WorkspaceViewId;
  inquiriesCount: number;
  contentCount: number;
  coordinationPendingCount: number;
  hcpCount: number;
  reviewQueueCount: number;
  auditCount: number;
  onCloseMobile: () => void;
  onSelectView: (view: WorkspaceViewId) => void;
  showCloseButton?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs">
            <ShieldCheckIcon className="h-4.5 w-4.5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-slate-900">
              MedConnect AI
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              HCP Engagement
            </div>
          </div>
        </div>
        {showCloseButton && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <div className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const viewId = item.viewId;
          const isActive = activeView === viewId;
          const badgeValue =
            viewId === "medical-inquiries"
              ? inquiriesCount
              : viewId === "content-library"
                ? contentCount
                : viewId === "engagement-coordination"
                  ? coordinationPendingCount
                  : viewId === "hcp-directory"
                    ? hcpCount
                    : viewId === "review-queue"
                      ? reviewQueueCount
                      : viewId === "audit-trail"
                        ? auditCount
                        : null;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                onSelectView(viewId);
                onCloseMobile();
              }}
              className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100"
                  : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    isActive
                      ? "text-blue-700"
                      : "text-slate-500 group-hover:text-slate-700"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeValue !== null && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? "bg-blue-100 text-blue-800"
                      : (item.viewId === "review-queue" ||
                            item.viewId === "engagement-coordination") &&
                          badgeValue > 0
                        ? "bg-amber-100 text-amber-900"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {badgeValue}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Subtle footer governance badge */}
      <div className="border-t border-slate-200 p-4">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Prototype Safeguards
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Simulated AI, synthetic data &amp; in-memory session roles only. No
            external messages are sent.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  activeView,
  inquiriesCount,
  contentCount,
  coordinationPendingCount,
  hcpCount,
  reviewQueueCount,
  auditCount,
  mobileOpen,
  onCloseMobile,
  onSelectView,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            activeView={activeView}
            inquiriesCount={inquiriesCount}
            contentCount={contentCount}
            coordinationPendingCount={coordinationPendingCount}
            hcpCount={hcpCount}
            reviewQueueCount={reviewQueueCount}
            auditCount={auditCount}
            onCloseMobile={onCloseMobile}
            onSelectView={onSelectView}
          />
        </div>
      </aside>

      {/* Tablet / Mobile slide-over sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 shadow-lg">
            <SidebarContent
              activeView={activeView}
              inquiriesCount={inquiriesCount}
              contentCount={contentCount}
              coordinationPendingCount={coordinationPendingCount}
              hcpCount={hcpCount}
              reviewQueueCount={reviewQueueCount}
              auditCount={auditCount}
              onCloseMobile={onCloseMobile}
              onSelectView={onSelectView}
              showCloseButton
            />
          </div>
        </div>
      )}
    </>
  );
}
