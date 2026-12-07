"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRightIcon,
  ClipboardCheckIcon,
  CloseIcon,
  CoordinationIcon,
  LoaderSpinnerIcon,
  UsersIcon,
} from "@/components/icons";
import { AuditTrailView } from "@/components/dashboard/AuditTrailView";
import { CompliancePanel } from "@/components/dashboard/CompliancePanel";
import { ContentLibraryView } from "@/components/dashboard/ContentLibraryView";
import { CoordinationDetailView } from "@/components/dashboard/CoordinationDetailView";
import { EngagementCoordinationView } from "@/components/dashboard/EngagementCoordinationView";
import { HCPDirectoryView } from "@/components/dashboard/HCPDirectoryView";
import { HCPProfileView } from "@/components/dashboard/HCPProfileView";
import { Header } from "@/components/dashboard/Header";
import { InquiryDetailDrawer } from "@/components/dashboard/InquiryDetailDrawer";
import { InquiryTable } from "@/components/dashboard/InquiryTable";
import { NewInquiryModal } from "@/components/dashboard/NewInquiryModal";
import { ProposeOutreachModal } from "@/components/dashboard/ProposeOutreachModal";
import { ReviewDetailView } from "@/components/dashboard/ReviewDetailView";
import { ReviewQueueView } from "@/components/dashboard/ReviewQueueView";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { SummaryCards } from "@/components/dashboard/SummaryCards";
import { APPROVED_CONTENT_LIBRARY } from "@/data/approved-content";
import {
  INITIAL_COORDINATION_DECISIONS,
  INITIAL_PROPOSED_OUTREACHES,
} from "@/data/mock-coordination";
import {
  INITIAL_MOCK_HCPS,
  INITIAL_MOCK_INTERACTIONS,
} from "@/data/mock-hcps";
import {
  DEMO_SUMMARY_METRICS,
  DEMO_USER_PROFILES,
  INQUIRY_STATUSES,
  INITIAL_AUDIT_LOG,
  INITIAL_DEMO_NOTIFICATIONS,
  INITIAL_MOCK_INQUIRIES,
} from "@/data/mock-inquiries";
import {
  applyCoordinationDecision,
  buildAllCoordinationItems,
  buildCoordinationItem,
  buildSeededCoordinationAuditEntries,
  createEvidenceInspectionAuditEntry,
  createProposalAuditEntries,
  createSessionProposedOutreach,
} from "@/lib/engagement-coordination";
import {
  createSessionHCPProfile,
  findMatchingHCP,
  getHCPInquiries,
  getHCPInteractions,
} from "@/lib/hcp-insights";
import { processInquiry } from "@/lib/inquiry-processor";
import {
  applyApproveDecision,
  applyControlledRelease,
  applyDraftEdit,
  applyEscalateDecision,
  applyRejectDecision,
  canReprocessInquiryRecord,
  createProcessingAuditEntries,
  createSubmissionAuditEntry,
  formatSessionTimestamp,
  isInquiryInReviewQueue,
} from "@/lib/review-workflow";
import type {
  CoordinationDecisionRecord,
  CoordinationDecisionType,
  CoordinationItem,
  ProposedOutreach,
  ProposeOutreachInput,
} from "@/types/coordination";
import type { HCPProfile } from "@/types/hcp";
import type {
  AuditLogEntry,
  DemoNotification,
  DemoSummaryMetric,
  DemoUserRoleId,
  InquiryPriority,
  InquiryStatus,
  MedicalInquiry,
  NewInquiryInput,
  WorkspaceViewId,
} from "@/types/inquiry";

interface NoticeBanner {
  kind: "info" | "success" | "processing";
  message: string;
  inquiryId?: string;
}

export interface ActiveProcessingState {
  mode: "initial" | "reprocess";
  stepIndex: number;
}

const NEXT_ID_START = 419;
const NEXT_COORDINATION_ID_START = 511;
const NEXT_COORDINATION_DECISION_START = 2;
const PIPELINE_STEP_DELAYS_MS = [220, 440, 660] as const;
const PIPELINE_COMPLETE_DELAY_MS = 900;

const INITIAL_SEEDED_COORDINATION_ITEMS = buildAllCoordinationItems({
  proposals: INITIAL_PROPOSED_OUTREACHES,
  hcps: INITIAL_MOCK_HCPS,
  inquiries: INITIAL_MOCK_INQUIRIES,
  interactions: INITIAL_MOCK_INTERACTIONS,
  decisionsByCoordId: INITIAL_COORDINATION_DECISIONS,
});

const INITIAL_COMBINED_AUDIT_LOG: readonly AuditLogEntry[] = [
  ...INITIAL_AUDIT_LOG,
  ...buildSeededCoordinationAuditEntries(
    INITIAL_SEEDED_COORDINATION_ITEMS,
    INITIAL_AUDIT_LOG.length + 1
  ),
];

const INITIAL_PENDING_COUNT = INITIAL_MOCK_INQUIRIES.filter(
  (i) =>
    i.status === "Pending Medical Review" ||
    i.status === "AI Draft Ready" ||
    i.status === "Draft Rejected"
).length;
const INITIAL_ESCALATED_COUNT = INITIAL_MOCK_INQUIRIES.filter(
  (i) => i.status === "Escalated"
).length;
const INITIAL_RESOLVED_COUNT = INITIAL_MOCK_INQUIRIES.filter(
  (i) => i.status === "Resolved"
).length;

export function DashboardClient() {
  const [activeView, setActiveView] = useState<WorkspaceViewId>("dashboard");
  const [inquiries, setInquiries] = useState<MedicalInquiry[]>(
    INITIAL_MOCK_INQUIRIES
  );
  const [hcps, setHcps] = useState<HCPProfile[]>(() => [...INITIAL_MOCK_HCPS]);
  const [proposals, setProposals] = useState<ProposedOutreach[]>(() => [
    ...INITIAL_PROPOSED_OUTREACHES,
  ]);
  const [coordinationDecisions, setCoordinationDecisions] = useState<
    Record<string, readonly CoordinationDecisionRecord[]>
  >(() => ({ ...INITIAL_COORDINATION_DECISIONS }));
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() => [
    ...INITIAL_COMBINED_AUDIT_LOG,
  ]);
  const nextSequenceRef = useRef<number>(NEXT_ID_START);
  const nextAuditSeqRef = useRef<number>(INITIAL_COMBINED_AUDIT_LOG.length + 1);
  const nextSessionHcpSeqRef = useRef<number>(1);
  const nextCoordinationSeqRef = useRef<number>(NEXT_COORDINATION_ID_START);
  const nextCoordinationDecisionSeqRef = useRef<number>(
    NEXT_COORDINATION_DECISION_START
  );

  const [activeUserId, setActiveUserId] = useState<DemoUserRoleId>(
    DEMO_USER_PROFILES[0].id
  );
  const [processingStates, setProcessingStates] = useState<
    Record<string, ActiveProcessingState>
  >({});
  const activeTimersRef = useRef<
    Map<string, ReturnType<typeof setTimeout>[]>
  >(new Map());
  const triggeredSubmissionsRef = useRef<Set<string>>(new Set());

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "All">(
    "All"
  );
  const [priorityFilter, setPriorityFilter] = useState<InquiryPriority | "All">(
    "All"
  );
  const [inquiryCountryFilter, setInquiryCountryFilter] =
    useState<string>("All");
  const [inquiryProductFilter, setInquiryProductFilter] =
    useState<string>("All");
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(
    null
  );
  const [reviewInquiryId, setReviewInquiryId] = useState<string | null>(null);
  const [selectedHCPId, setSelectedHCPId] = useState<string | null>(null);
  const [selectedCoordinationId, setSelectedCoordinationId] = useState<
    string | null
  >(null);
  const [hcpReturnContext, setHcpReturnContext] = useState<{
    view: WorkspaceViewId;
    reviewInquiryId: string | null;
    coordinationId: string | null;
  } | null>(null);
  const [auditFilterTarget, setAuditFilterTarget] = useState<{
    inquiryId: string;
    hcpId: string;
    nonce: number;
  }>({ inquiryId: "All", hcpId: "All", nonce: 0 });

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [proposeModalOpen, setProposeModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);
  const [notifications, setNotifications] = useState<DemoNotification[]>(() =>
    INITIAL_DEMO_NOTIFICATIONS.map((item) => ({ ...item }))
  );

  useEffect(() => {
    const timersMap = activeTimersRef.current;
    return () => {
      for (const timerList of timersMap.values()) {
        for (const timerId of timerList) {
          clearTimeout(timerId);
        }
      }
      timersMap.clear();
    };
  }, []);

  const activeUser = useMemo(
    () =>
      DEMO_USER_PROFILES.find((profile) => profile.id === activeUserId) ??
      DEMO_USER_PROFILES[0],
    [activeUserId]
  );

  const selectedInquiry = useMemo(
    () =>
      selectedInquiryId
        ? inquiries.find((item) => item.id === selectedInquiryId) ?? null
        : null,
    [inquiries, selectedInquiryId]
  );

  const activeReviewInquiry = useMemo(
    () =>
      reviewInquiryId
        ? inquiries.find((item) => item.id === reviewInquiryId) ?? null
        : null,
    [inquiries, reviewInquiryId]
  );

  const selectedHCP = useMemo(
    () =>
      selectedHCPId
        ? hcps.find((item) => item.hcpId === selectedHCPId) ?? null
        : null,
    [hcps, selectedHCPId]
  );

  const selectedHCPInquiries = useMemo(
    () =>
      selectedHCP ? getHCPInquiries(selectedHCP.hcpId, inquiries) : [],
    [selectedHCP, inquiries]
  );

  const selectedHCPInteractions = useMemo(
    () =>
      selectedHCP
        ? getHCPInteractions(
            selectedHCP.hcpId,
            INITIAL_MOCK_INTERACTIONS,
            inquiries
          )
        : [],
    [selectedHCP, inquiries]
  );

  const coordinationItems = useMemo(
    () =>
      buildAllCoordinationItems({
        proposals,
        hcps,
        inquiries,
        interactions: INITIAL_MOCK_INTERACTIONS,
        decisionsByCoordId: coordinationDecisions,
      }),
    [proposals, hcps, inquiries, coordinationDecisions]
  );

  const coordinationPendingCount = useMemo(
    () =>
      coordinationItems.filter(
        (item) =>
          item.status === "Pending Decision" ||
          item.status === "Conflict Flagged" ||
          item.status === "Compliance Blocked" ||
          item.status === "Medical Affairs Review Requested"
      ).length,
    [coordinationItems]
  );

  const selectedCoordinationItem = useMemo(
    () =>
      selectedCoordinationId
        ? coordinationItems.find((item) => item.id === selectedCoordinationId) ??
          null
        : null,
    [coordinationItems, selectedCoordinationId]
  );

  const selectedCoordinationProfile = useMemo(
    () =>
      selectedCoordinationItem
        ? hcps.find((h) => h.hcpId === selectedCoordinationItem.hcpId) ?? null
        : null,
    [hcps, selectedCoordinationItem]
  );

  const selectedCoordinationAuditEntries = useMemo(() => {
    if (!selectedCoordinationItem) return [];
    return auditLog.filter(
      (entry) =>
        entry.coordinationId === selectedCoordinationItem.id ||
        entry.hcpId === selectedCoordinationItem.hcpId
    );
  }, [auditLog, selectedCoordinationItem]);

  const selectedHCPCoordinationItems = useMemo(
    () =>
      selectedHCP
        ? coordinationItems.filter((item) => item.hcpId === selectedHCP.hcpId)
        : [],
    [selectedHCP, coordinationItems]
  );

  const selectedProcessingState = selectedInquiry
    ? processingStates[selectedInquiry.id]
    : undefined;

  const processingInquiryIds = useMemo(
    () => new Set(Object.keys(processingStates)),
    [processingStates]
  );

  const reviewQueueInquiries = useMemo(
    () => inquiries.filter(isInquiryInReviewQueue),
    [inquiries]
  );

  const addedSessionCount = inquiries.length - INITIAL_MOCK_INQUIRIES.length;

  const dynamicSummaryMetrics = useMemo<readonly DemoSummaryMetric[]>(() => {
    const currentPending = inquiries.filter(
      (i) =>
        i.status === "Pending Medical Review" ||
        i.status === "AI Draft Ready" ||
        i.status === "Draft Rejected"
    ).length;
    const currentEscalated = inquiries.filter(
      (i) => i.status === "Escalated"
    ).length;
    const currentResolved = inquiries.filter(
      (i) => i.status === "Resolved"
    ).length;

    const pendingDelta = currentPending - INITIAL_PENDING_COUNT;
    const escalatedDelta = currentEscalated - INITIAL_ESCALATED_COUNT;
    const resolvedDelta = currentResolved - INITIAL_RESOLVED_COUNT;

    return DEMO_SUMMARY_METRICS.map((metric) => {
      if (metric.id === "total") {
        return { ...metric, value: metric.value + addedSessionCount };
      }
      if (metric.id === "pending") {
        return { ...metric, value: Math.max(0, metric.value + pendingDelta) };
      }
      if (metric.id === "escalated") {
        return { ...metric, value: Math.max(0, metric.value + escalatedDelta) };
      }
      if (metric.id === "resolved") {
        return { ...metric, value: Math.max(0, metric.value + resolvedDelta) };
      }
      return metric;
    });
  }, [inquiries, addedSessionCount]);

  const availableInquiryCountries = useMemo(
    () => Array.from(new Set(inquiries.map((i) => i.country))).sort(),
    [inquiries]
  );

  const availableInquiryProducts = useMemo(
    () => Array.from(new Set(inquiries.map((i) => i.productName))).sort(),
    [inquiries]
  );

  const inquiryStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const status of INQUIRY_STATUSES) {
      counts[status] = 0;
    }
    for (const inquiry of inquiries) {
      counts[inquiry.status] = (counts[inquiry.status] ?? 0) + 1;
    }
    return counts;
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return inquiries.filter((inquiry) => {
      const matchesSearch =
        normalizedQuery.length === 0 ||
        inquiry.hcpName.toLowerCase().includes(normalizedQuery) ||
        inquiry.id.toLowerCase().includes(normalizedQuery) ||
        (inquiry.hcpId?.toLowerCase().includes(normalizedQuery) ?? false) ||
        inquiry.specialty.toLowerCase().includes(normalizedQuery) ||
        inquiry.country.toLowerCase().includes(normalizedQuery) ||
        inquiry.topic.toLowerCase().includes(normalizedQuery) ||
        inquiry.productName.toLowerCase().includes(normalizedQuery) ||
        inquiry.channel.toLowerCase().includes(normalizedQuery);

      const matchesStatus =
        statusFilter === "All" || inquiry.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" || inquiry.priority === priorityFilter;

      const matchesCountry =
        inquiryCountryFilter === "All" ||
        inquiry.country === inquiryCountryFilter;

      const matchesProduct =
        inquiryProductFilter === "All" ||
        inquiry.productName === inquiryProductFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesCountry &&
        matchesProduct
      );
    });
  }, [
    inquiries,
    searchQuery,
    statusFilter,
    priorityFilter,
    inquiryCountryFilter,
    inquiryProductFilter,
  ]);

  const headerContextOverride = useMemo(() => {
    if (activeView === "hcp-directory" && selectedHCP) {
      return {
        title: `HCP 360° Profile — ${selectedHCP.fullName}`,
        subtitle: `${selectedHCP.hcpId} · ${selectedHCP.specialty} · ${selectedHCP.organization} (${selectedHCP.country})`,
        hideSearch: true,
      };
    }
    if (activeView === "review-queue" && activeReviewInquiry) {
      return {
        title: `Medical Affairs Review — ${activeReviewInquiry.id}`,
        subtitle: `${activeReviewInquiry.hcpName} · ${activeReviewInquiry.productName} · ${activeReviewInquiry.topic}`,
        hideSearch: true,
      };
    }
    if (
      activeView === "engagement-coordination" &&
      selectedCoordinationItem
    ) {
      return {
        title: `Coordination Details — ${selectedCoordinationItem.id}`,
        subtitle: `${selectedCoordinationItem.hcpName} (${selectedCoordinationItem.hcpId}) · ${selectedCoordinationItem.productName} · ${selectedCoordinationItem.country}`,
        hideSearch: true,
      };
    }
    return undefined;
  }, [
    activeView,
    selectedHCP,
    activeReviewInquiry,
    selectedCoordinationItem,
  ]);

  const selectedInquiryAuditCount = useMemo(() => {
    if (!selectedInquiry) return 0;
    return auditLog.filter((entry) => entry.inquiryId === selectedInquiry.id)
      .length;
  }, [auditLog, selectedInquiry]);

  const activeReviewAuditEntries = useMemo(() => {
    if (!activeReviewInquiry) return [];
    return auditLog.filter(
      (entry) => entry.inquiryId === activeReviewInquiry.id
    );
  }, [auditLog, activeReviewInquiry]);

  const selectedCanReprocess = selectedInquiry
    ? canReprocessInquiryRecord(selectedInquiry, activeUser)
    : false;

  const handleCloseMobile = useCallback(() => setMobileMenuOpen(false), []);
  const handleCloseDrawer = useCallback(() => setSelectedInquiryId(null), []);
  const handleCloseModal = useCallback(() => setNewModalOpen(false), []);
  const handleCloseProposeModal = useCallback(
    () => setProposeModalOpen(false),
    []
  );
  const handleSelectInquiry = useCallback(
    (inquiry: MedicalInquiry) => setSelectedInquiryId(inquiry.id),
    []
  );

  const appendAuditEntries = useCallback((entries: AuditLogEntry[]) => {
    if (entries.length === 0) return;
    setAuditLog((prev) => [...prev, ...entries]);
  }, []);

  const runSimulatedPipeline = useCallback(
    (
      targetInquiry: MedicalInquiry,
      mode: "initial" | "reprocess",
      triggeredByRole?: string
    ) => {
      if (
        targetInquiry.status === "Resolved" ||
        targetInquiry.status === "Approved – Ready for Release" ||
        targetInquiry.status === "Draft Rejected" ||
        Boolean(targetInquiry.reviewDecision)
      ) {
        return;
      }

      if (mode === "initial") {
        if (triggeredSubmissionsRef.current.has(targetInquiry.id)) {
          return;
        }
        triggeredSubmissionsRef.current.add(targetInquiry.id);
      }

      if (activeTimersRef.current.has(targetInquiry.id)) {
        return;
      }

      setProcessingStates((prev) => ({
        ...prev,
        [targetInquiry.id]: { mode, stepIndex: 0 },
      }));

      setNotice({
        kind: "processing",
        message:
          mode === "reprocess"
            ? `Re-processing ${targetInquiry.id} (${triggeredByRole ?? "Authorized Internal"}) — running simulated AI classification, approved content validation, and compliance routing...`
            : `Inquiry ${targetInquiry.id} for ${targetInquiry.hcpName} submitted — automatically running simulated AI classification, approved content validation, and compliance routing...`,
        inquiryId: targetInquiry.id,
      });

      const scheduledTimers: ReturnType<typeof setTimeout>[] = [];

      PIPELINE_STEP_DELAYS_MS.forEach((delayMs, idx) => {
        const nextStep = idx + 1;
        const stepTimer = setTimeout(() => {
          setProcessingStates((prev) => {
            const existing = prev[targetInquiry.id];
            if (!existing) return prev;
            return {
              ...prev,
              [targetInquiry.id]: { ...existing, stepIndex: nextStep },
            };
          });
        }, delayMs);
        scheduledTimers.push(stepTimer);
      });

      const completionTimer = setTimeout(() => {
        activeTimersRef.current.delete(targetInquiry.id);

        const timestamp = formatSessionTimestamp();
        const processed = processInquiry(targetInquiry, {
          triggerType: mode === "reprocess" ? "reprocess" : "automatic",
          triggeredByRole: mode === "reprocess" ? triggeredByRole : undefined,
          processedTimestamp: timestamp,
        });

        setInquiries((prev) =>
          prev.map((item) =>
            item.id === targetInquiry.id &&
            item.status !== "Resolved" &&
            !item.reviewDecision
              ? processed
              : item
          )
        );

        const processingAuditEntries = createProcessingAuditEntries(
          processed,
          mode,
          targetInquiry.status,
          timestamp,
          nextAuditSeqRef.current,
          triggeredByRole
        );
        nextAuditSeqRef.current += processingAuditEntries.length;
        appendAuditEntries(processingAuditEntries);

        setProcessingStates((prev) => {
          if (!(targetInquiry.id in prev)) return prev;
          const next = { ...prev };
          delete next[targetInquiry.id];
          return next;
        });

        if (processed.aiProcessing) {
          const { classification, routing } = processed.aiProcessing;
          setNotice({
            kind: "success",
            message:
              mode === "reprocess"
                ? `${processed.id} re-processed by ${triggeredByRole ?? "Authorized Internal"} — Classified as ${classification.category} (${classification.confidence}% confidence) and routed to ${routing.outcome}.`
                : `${processed.id} automatically processed — Classified as ${classification.category} (${classification.confidence}% confidence) and routed to ${routing.outcome}.`,
            inquiryId: processed.id,
          });
        }
      }, PIPELINE_COMPLETE_DELAY_MS);

      scheduledTimers.push(completionTimer);
      activeTimersRef.current.set(targetInquiry.id, scheduledTimers);
    },
    [appendAuditEntries]
  );

  const handleReprocessInquiry = useCallback(
    (inquiryId: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target || !canReprocessInquiryRecord(target, activeUser)) {
        return;
      }

      const mode = target.aiProcessing ? "reprocess" : "initial";
      runSimulatedPipeline(target, mode, activeUser.roleTitle);
    },
    [activeUser, inquiries, runSimulatedPipeline]
  );

  const handleSaveDraftEdit = useCallback(
    (inquiryId: string, updatedText: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target) {
        return { ok: false, error: "Inquiry not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyDraftEdit(
        target,
        updatedText,
        activeUser,
        timestamp,
        nextAuditSeqRef.current
      );

      if (!result.ok || !result.updatedInquiry) {
        return { ok: false, error: result.error };
      }

      const updatedInquiry = result.updatedInquiry;
      nextAuditSeqRef.current += result.newAuditEntries.length;
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? updatedInquiry : item))
      );
      appendAuditEntries(result.newAuditEntries);
      setNotice({
        kind: "info",
        message: `Draft revision saved for ${inquiryId} by ${activeUser.roleTitle} (Simulated) and recorded in the Audit Trail.`,
        inquiryId,
      });
      return { ok: true };
    },
    [activeUser, appendAuditEntries, inquiries]
  );

  const handleApproveInquiry = useCallback(
    (inquiryId: string, comments: string, unsavedDraftText?: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target) {
        return { ok: false, error: "Inquiry not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyApproveDecision(
        target,
        comments,
        activeUser,
        timestamp,
        nextAuditSeqRef.current,
        unsavedDraftText
      );

      if (!result.ok || !result.updatedInquiry) {
        return { ok: false, error: result.error };
      }

      const updatedInquiry = result.updatedInquiry;
      nextAuditSeqRef.current += result.newAuditEntries.length;
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? updatedInquiry : item))
      );
      appendAuditEntries(result.newAuditEntries);
      setNotice({
        kind: "success",
        message: `${inquiryId} approved by ${activeUser.roleTitle} (Simulated) — status updated to "Approved – Ready for Release". Not sent automatically.`,
        inquiryId,
      });
      return { ok: true };
    },
    [activeUser, appendAuditEntries, inquiries]
  );

  const handleRejectInquiry = useCallback(
    (inquiryId: string, reason: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target) {
        return { ok: false, error: "Inquiry not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyRejectDecision(
        target,
        reason,
        activeUser,
        timestamp,
        nextAuditSeqRef.current
      );

      if (!result.ok || !result.updatedInquiry) {
        return { ok: false, error: result.error };
      }

      const updatedInquiry = result.updatedInquiry;
      nextAuditSeqRef.current += result.newAuditEntries.length;
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? updatedInquiry : item))
      );
      appendAuditEntries(result.newAuditEntries);
      setNotice({
        kind: "info",
        message: `${inquiryId} draft rejected by ${activeUser.roleTitle} (Simulated). Reason recorded in Audit Trail; inquiry remains open for follow-up.`,
        inquiryId,
      });
      return { ok: true };
    },
    [activeUser, appendAuditEntries, inquiries]
  );

  const handleEscalateInquiry = useCallback(
    (inquiryId: string, reason: string, responsibleTeam: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target) {
        return { ok: false, error: "Inquiry not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyEscalateDecision(
        target,
        reason,
        responsibleTeam,
        activeUser,
        timestamp,
        nextAuditSeqRef.current
      );

      if (!result.ok || !result.updatedInquiry) {
        return { ok: false, error: result.error };
      }

      const updatedInquiry = result.updatedInquiry;
      nextAuditSeqRef.current += result.newAuditEntries.length;
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? updatedInquiry : item))
      );
      appendAuditEntries(result.newAuditEntries);
      setNotice({
        kind: "info",
        message: `${inquiryId} escalated to ${updatedInquiry.assignedReviewer} by ${activeUser.roleTitle} (Simulated). Response remains blocked.`,
        inquiryId,
      });
      return { ok: true };
    },
    [activeUser, appendAuditEntries, inquiries]
  );

  const handleAuthorizeRelease = useCallback(
    (inquiryId: string, releaseComments: string) => {
      const target = inquiries.find((item) => item.id === inquiryId);
      if (!target) {
        return { ok: false, error: "Inquiry not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyControlledRelease(
        target,
        releaseComments,
        activeUser,
        timestamp,
        nextAuditSeqRef.current
      );

      if (!result.ok || !result.updatedInquiry) {
        return { ok: false, error: result.error };
      }

      const updatedInquiry = result.updatedInquiry;
      nextAuditSeqRef.current += result.newAuditEntries.length;
      setInquiries((prev) =>
        prev.map((item) => (item.id === inquiryId ? updatedInquiry : item))
      );
      appendAuditEntries(result.newAuditEntries);
      setNotice({
        kind: "success",
        message: `Separate controlled release recorded for ${inquiryId} (Simulated) and inquiry closed as Resolved.`,
        inquiryId,
      });
      return { ok: true };
    },
    [activeUser, appendAuditEntries, inquiries]
  );

  function handleSelectUserRole(roleId: DemoUserRoleId) {
    const profile = DEMO_USER_PROFILES.find((item) => item.id === roleId);
    if (!profile || profile.id === activeUserId) return;

    setActiveUserId(profile.id);
    setNotice({
      kind: "info",
      message: `Switched simulated role to ${profile.roleTitle} (${profile.accessLabel}). ${profile.permissionSummary}`,
    });
  }

  function handleResetFilters() {
    setSearchQuery("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setInquiryCountryFilter("All");
    setInquiryProductFilter("All");
  }

  function handleAddInquiry(input: NewInquiryInput) {
    if (!activeUser.canSubmitInquiry) {
      setNotice({
        kind: "info",
        message: `${activeUser.roleTitle} has read-only access and cannot submit new inquiries.`,
      });
      return;
    }

    const idNumber = String(nextSequenceRef.current).padStart(4, "0");
    nextSequenceRef.current += 1;

    const matchedHcp = findMatchingHCP(hcps, {
      hcpId: input.hcpId,
      hcpName: input.hcpName,
    });
    let resolvedHcpId = matchedHcp?.hcpId;
    if (!resolvedHcpId) {
      const sessionProfile = createSessionHCPProfile({
        hcpName: input.hcpName,
        specialty: input.specialty,
        country: input.country,
        sequenceNumber: nextSessionHcpSeqRef.current,
      });
      nextSessionHcpSeqRef.current += 1;
      resolvedHcpId = sessionProfile.hcpId;
      setHcps((prev) => [sessionProfile, ...prev]);
    }

    const timestamp = formatSessionTimestamp();
    const newInquiry: MedicalInquiry = {
      id: `MI-2026-${idNumber}`,
      hcpName: matchedHcp?.fullName ?? input.hcpName,
      hcpId: resolvedHcpId,
      specialty: input.specialty,
      country: input.country,
      topic: input.topic,
      priority: input.priority,
      status: "New",
      receivedAt: "Just now",
      productName: input.productName,
      channel: input.channel,
      questionSummary: input.questionSummary,
      requiresHumanReview: true,
    };

    const submitEntry = createSubmissionAuditEntry(
      newInquiry,
      activeUser.roleTitle,
      timestamp,
      nextAuditSeqRef.current
    );
    nextAuditSeqRef.current += 1;

    setInquiries((prev) => [newInquiry, ...prev]);
    appendAuditEntries([submitEntry]);
    setNewModalOpen(false);
    setSelectedInquiryId(newInquiry.id);
    runSimulatedPipeline(newInquiry, "initial");
  }

  const handleRecordEvidenceInspection = useCallback(
    (item: CoordinationItem, context: string) => {
      const timestamp = formatSessionTimestamp();
      const entry = createEvidenceInspectionAuditEntry({
        item,
        actor: activeUser,
        timestamp,
        sequence: nextAuditSeqRef.current,
        inspectionContext: context,
      });
      nextAuditSeqRef.current += 1;
      appendAuditEntries([entry]);
    },
    [activeUser, appendAuditEntries]
  );

  const handleSelectCoordination = useCallback(
    (item: CoordinationItem) => {
      setSelectedInquiryId(null);
      setActiveView("engagement-coordination");
      setSelectedCoordinationId(item.id);
      handleRecordEvidenceInspection(
        item,
        `Opened coordination details and inspected conflict/guardrail evidence for ${item.id}.`
      );
    },
    [handleRecordEvidenceInspection]
  );

  const handleSubmitCoordinationDecision = useCallback(
    (
      coordinationId: string,
      decision: CoordinationDecisionType,
      reason: string
    ) => {
      const target = coordinationItems.find(
        (item) => item.id === coordinationId
      );
      if (!target) {
        return { ok: false, error: "Coordination record not found." };
      }

      const timestamp = formatSessionTimestamp();
      const result = applyCoordinationDecision({
        item: target,
        decision,
        reason,
        actor: activeUser,
        timestamp,
        nextAuditSequence: nextAuditSeqRef.current,
        decisionIndex: nextCoordinationDecisionSeqRef.current,
      });

      if (result.newAuditEntries.length > 0) {
        nextAuditSeqRef.current += result.newAuditEntries.length;
        appendAuditEntries(result.newAuditEntries);
      }

      if (!result.ok || !result.decisionRecord) {
        return { ok: false, error: result.error };
      }

      const recorded = result.decisionRecord;
      nextCoordinationDecisionSeqRef.current += 1;
      setCoordinationDecisions((prev) => ({
        ...prev,
        [coordinationId]: [...(prev[coordinationId] ?? []), recorded],
      }));

      setNotice({
        kind: decision === "Approved" ? "success" : "info",
        message:
          decision === "Approved"
            ? `${coordinationId} (${target.hcpName}) approved by ${activeUser.roleTitle} (Simulated) — proposed next step approved only; no external communication sent.`
            : `${coordinationId} (${target.hcpName}) marked "${decision}" by ${activeUser.roleTitle} (Simulated) and logged in the Audit Trail.`,
      });

      return { ok: true };
    },
    [activeUser, appendAuditEntries, coordinationItems]
  );

  const handleProposeOutreach = useCallback(
    (input: ProposeOutreachInput) => {
      const timestamp = formatSessionTimestamp();
      const created = createSessionProposedOutreach({
        input,
        actor: activeUser,
        timestamp,
        sequenceNumber: nextCoordinationSeqRef.current,
      });

      if (!created.ok || !created.proposal) {
        setNotice({
          kind: "info",
          message:
            created.error ??
            "Unable to submit outreach proposal with the current role.",
        });
        return;
      }

      const proposal = created.proposal;
      nextCoordinationSeqRef.current += 1;

      const profile = hcps.find((h) => h.hcpId === proposal.hcpId);
      if (!profile) {
        return;
      }

      const evaluatedItem = buildCoordinationItem({
        proposal,
        profile,
        inquiries,
        interactions: INITIAL_MOCK_INTERACTIONS,
        decisionHistory: [],
      });

      const auditEntries = createProposalAuditEntries({
        item: evaluatedItem,
        actor: activeUser,
        timestamp,
        startSequence: nextAuditSeqRef.current,
      });
      nextAuditSeqRef.current += auditEntries.length;

      setProposals((prev) => [proposal, ...prev]);
      appendAuditEntries(auditEntries);
      setProposeModalOpen(false);
      setActiveView("engagement-coordination");
      setSelectedCoordinationId(proposal.id);

      setNotice({
        kind: evaluatedItem.guardrails.approvalPermitted ? "success" : "info",
        message: `${proposal.id} proposed for ${profile.fullName} (${proposal.proposedChannel}, ${proposal.activityType}) — ${evaluatedItem.conflicts.length} conflict(s) detected; simulated AI recommends "${evaluatedItem.recommendation.recommendedAction}".`,
      });
    },
    [activeUser, appendAuditEntries, hcps, inquiries]
  );

  function handleSelectView(view: WorkspaceViewId) {
    setActiveView(view);
    setSearchQuery("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setInquiryCountryFilter("All");
    setInquiryProductFilter("All");
    if (view === "engagement-coordination") {
      setSelectedCoordinationId(null);
    }
    if (view === "hcp-directory") {
      setSelectedHCPId(null);
      setHcpReturnContext(null);
    }
    if (view === "review-queue") {
      setReviewInquiryId(null);
    }
    if (view === "audit-trail") {
      setAuditFilterTarget((prev) => ({
        inquiryId: "All",
        hcpId: "All",
        nonce: prev.nonce + 1,
      }));
    }
  }

  function handleOpenHCPProfile(hcpId: string) {
    const match = hcps.find((item) => item.hcpId === hcpId);
    if (!match) return;

    setSelectedInquiryId(null);
    if (activeView !== "hcp-directory") {
      setHcpReturnContext({
        view: activeView,
        reviewInquiryId:
          activeView === "review-queue" ? reviewInquiryId : null,
        coordinationId:
          activeView === "engagement-coordination"
            ? selectedCoordinationId
            : null,
      });
    } else if (selectedHCPId !== match.hcpId) {
      setHcpReturnContext(null);
    }
    setActiveView("hcp-directory");
    setSelectedHCPId(match.hcpId);
  }

  function handleBackFromHCPProfile() {
    if (hcpReturnContext) {
      setActiveView(hcpReturnContext.view);
      if (hcpReturnContext.view === "review-queue") {
        setReviewInquiryId(hcpReturnContext.reviewInquiryId);
      }
      if (hcpReturnContext.view === "engagement-coordination") {
        setSelectedCoordinationId(hcpReturnContext.coordinationId);
      }
      setSelectedHCPId(null);
      setHcpReturnContext(null);
      return;
    }
    setSelectedHCPId(null);
  }

  function handleBackToHCPDirectory() {
    setSelectedHCPId(null);
    setHcpReturnContext(null);
    setActiveView("hcp-directory");
  }

  function handleOpenInReviewQueue(inquiry: MedicalInquiry) {
    setSelectedInquiryId(null);
    setActiveView("review-queue");
    setReviewInquiryId(inquiry.id);
  }

  function handleOpenAuditTrailForInquiry(inquiryId: string) {
    setSelectedInquiryId(null);
    setAuditFilterTarget((prev) => ({
      inquiryId,
      hcpId: "All",
      nonce: prev.nonce + 1,
    }));
    setActiveView("audit-trail");
  }

  function handleOpenAuditTrailForHCP(hcpId: string) {
    setSelectedInquiryId(null);
    setAuditFilterTarget((prev) => ({
      inquiryId: "All",
      hcpId,
      nonce: prev.nonce + 1,
    }));
    setActiveView("audit-trail");
  }

  function handleSelectInquiryById(inquiryId: string) {
    const match = inquiries.find((item) => item.id === inquiryId);
    if (match) {
      setSelectedInquiryId(match.id);
    }
  }

  function handleSelectCoordinationById(coordinationId: string) {
    const match = coordinationItems.find((item) => item.id === coordinationId);
    if (match) {
      handleSelectCoordination(match);
    }
  }

  function handleSelectNotification(notification: DemoNotification) {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notification.id ? { ...item, unread: false } : item
      )
    );
    if (notification.targetInquiryId) {
      handleSelectInquiryById(notification.targetInquiryId);
      return;
    }
    if (notification.targetView) {
      handleSelectView(notification.targetView);
    }
  }

  function handleMarkAllNotificationsRead() {
    setNotifications((prev) =>
      prev.map((item) => ({ ...item, unread: false }))
    );
  }

  function handleViewNoticeInquiry() {
    if (!notice?.inquiryId) return;
    const match = inquiries.find((item) => item.id === notice.inquiryId);
    if (match) {
      if (activeView === "review-queue" && isInquiryInReviewQueue(match)) {
        setReviewInquiryId(match.id);
      } else {
        setSelectedInquiryId(match.id);
      }
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        inquiriesCount={inquiries.length}
        contentCount={APPROVED_CONTENT_LIBRARY.length}
        coordinationPendingCount={coordinationPendingCount}
        hcpCount={hcps.length}
        reviewQueueCount={reviewQueueInquiries.length}
        auditCount={auditLog.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={handleCloseMobile}
        onSelectView={handleSelectView}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeView={activeView}
          contextOverride={headerContextOverride}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onSelectNotification={handleSelectNotification}
          activeUser={activeUser}
          userProfiles={DEMO_USER_PROFILES}
          onSelectUserRole={handleSelectUserRole}
        />

        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Dismissible status / processing / governance notice */}
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
                notice.kind === "success"
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
                  : notice.kind === "processing"
                    ? "border-indigo-200 bg-indigo-50/85 text-indigo-950"
                    : "border-blue-200 bg-blue-50/80 text-slate-800"
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {notice.kind === "processing" && (
                  <LoaderSpinnerIcon className="h-4 w-4 shrink-0 animate-spin text-indigo-600 motion-reduce:animate-none" />
                )}
                <span>{notice.message}</span>
                {notice.inquiryId && (
                  <button
                    type="button"
                    onClick={handleViewNoticeInquiry}
                    className={`font-semibold underline underline-offset-2 ${
                      notice.kind === "success"
                        ? "text-emerald-800 hover:text-emerald-950"
                        : "text-indigo-800 hover:text-indigo-950"
                    }`}
                  >
                    View details
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notice"
                className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-black/5 hover:text-slate-800"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Active Workspace View */}
          {activeView === "dashboard" && (
            <>
              <SummaryCards
                metrics={dynamicSummaryMetrics}
                addedSessionCount={addedSessionCount}
              />

              {/* Connected Platform Capabilities Quick-Launch */}
              <section aria-label="Connected MedConnect AI platform capabilities">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleSelectView("review-queue")}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/25"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100">
                          <ClipboardCheckIcon className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          1. Medical Affairs Review Queue
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        <strong className="font-semibold text-slate-900 tabular-nums">
                          {reviewQueueInquiries.length}
                        </strong>{" "}
                        inquiries awaiting human verification, approval,
                        rejection, or escalation.
                      </p>
                    </div>
                    <ChevronRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectView("hcp-directory")}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/25"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                          <UsersIcon className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          2. HCP 360° Unified Profiles
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        <strong className="font-semibold text-slate-900 tabular-nums">
                          {hcps.length}
                        </strong>{" "}
                        synthetic HCPs unifying Medical Inquiries &amp;{" "}
                        <strong className="font-semibold text-slate-900 tabular-nums">
                          {INITIAL_MOCK_INTERACTIONS.length}
                        </strong>{" "}
                        4-channel interactions.
                      </p>
                    </div>
                    <ChevronRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectView("engagement-coordination")}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50/25"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70">
                          <CoordinationIcon className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          3. Engagement Coordination
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        <strong className="font-semibold text-slate-900 tabular-nums">
                          {coordinationPendingCount}
                        </strong>{" "}
                        pending outreach conflict checks, consent guardrails,
                        and next-best-action decisions.
                      </p>
                    </div>
                    <ChevronRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" />
                  </button>
                </div>
              </section>

              <CompliancePanel />

              <InquiryTable
                inquiries={filteredInquiries}
                totalCount={inquiries.length}
                statusFilter={statusFilter}
                priorityFilter={priorityFilter}
                searchQuery={searchQuery}
                processingInquiryIds={processingInquiryIds}
                canSubmitInquiry={activeUser.canSubmitInquiry}
                onStatusFilterChange={setStatusFilter}
                onPriorityFilterChange={setPriorityFilter}
                onResetFilters={handleResetFilters}
                onSelectInquiry={handleSelectInquiry}
                onSelectHCP={handleOpenHCPProfile}
                onOpenNewInquiry={() => {
                  if (activeUser.canSubmitInquiry) {
                    setNewModalOpen(true);
                  }
                }}
              />
            </>
          )}

          {activeView === "medical-inquiries" && (
            <div className="space-y-5">
              {/* Status Quick-Filter Cards */}
              <section aria-label="Medical inquiry breakdown by status">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
                  <button
                    type="button"
                    aria-pressed={statusFilter === "All"}
                    onClick={() => setStatusFilter("All")}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      statusFilter === "All"
                        ? "border-blue-300 bg-blue-50/60 ring-1 ring-blue-200"
                        : "border-slate-200/90 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-[11px] font-medium text-slate-500">
                      All Inquiries
                    </p>
                    <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                      {inquiries.length}
                    </p>
                  </button>

                  {INQUIRY_STATUSES.map((status) => {
                    const isSelected = statusFilter === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          setStatusFilter(isSelected ? "All" : status)
                        }
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          isSelected
                            ? "border-blue-300 bg-blue-50/60 ring-1 ring-blue-200"
                            : "border-slate-200/90 bg-white hover:border-slate-300"
                        }`}
                      >
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          {status}
                        </p>
                        <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                          {inquiryStatusCounts[status] ?? 0}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <InquiryTable
                heading="All Medical Inquiries"
                subtitle="Formal HCP clinical questions tracked separately from multi-channel Interactions. Select any row to inspect simulated AI processing, approved content validation, and workflow status."
                inquiries={filteredInquiries}
                totalCount={inquiries.length}
                statusFilter={statusFilter}
                priorityFilter={priorityFilter}
                countryFilter={inquiryCountryFilter}
                availableCountries={availableInquiryCountries}
                productFilter={inquiryProductFilter}
                availableProducts={availableInquiryProducts}
                searchQuery={searchQuery}
                processingInquiryIds={processingInquiryIds}
                canSubmitInquiry={activeUser.canSubmitInquiry}
                onStatusFilterChange={setStatusFilter}
                onPriorityFilterChange={setPriorityFilter}
                onCountryFilterChange={setInquiryCountryFilter}
                onProductFilterChange={setInquiryProductFilter}
                onResetFilters={handleResetFilters}
                onSelectInquiry={handleSelectInquiry}
                onSelectHCP={handleOpenHCPProfile}
                onOpenNewInquiry={() => {
                  if (activeUser.canSubmitInquiry) {
                    setNewModalOpen(true);
                  }
                }}
              />
            </div>
          )}

          {activeView === "content-library" && (
            <ContentLibraryView
              globalSearchQuery={searchQuery}
              onClearGlobalSearch={() => setSearchQuery("")}
            />
          )}

          {activeView === "engagement-coordination" &&
            (selectedCoordinationItem && selectedCoordinationProfile ? (
              <CoordinationDetailView
                key={selectedCoordinationItem.id}
                item={selectedCoordinationItem}
                profile={selectedCoordinationProfile}
                activeUser={activeUser}
                caseAuditEntries={selectedCoordinationAuditEntries}
                onBack={() => setSelectedCoordinationId(null)}
                onOpenHCPProfile={handleOpenHCPProfile}
                onSelectInquiryById={handleSelectInquiryById}
                onOpenAuditTrailForHCP={handleOpenAuditTrailForHCP}
                onSubmitDecision={handleSubmitCoordinationDecision}
                onRecordEvidenceInspection={(item, ctx) => {
                  handleRecordEvidenceInspection(item, ctx);
                  setNotice({
                    kind: "info",
                    message: `Supporting evidence inspection recorded in the Audit Trail for ${item.id} (${item.hcpId}).`,
                  });
                }}
              />
            ) : (
              <EngagementCoordinationView
                items={coordinationItems}
                totalRecentInteractions={INITIAL_MOCK_INTERACTIONS.length}
                activeUser={activeUser}
                globalSearchQuery={searchQuery}
                onSelectCoordination={handleSelectCoordination}
                onSelectHCP={handleOpenHCPProfile}
                onOpenProposeModal={() => {
                  if (activeUser.canProposeCoordination) {
                    setProposeModalOpen(true);
                  }
                }}
                onClearGlobalSearch={() => setSearchQuery("")}
              />
            ))}

          {activeView === "hcp-directory" &&
            (selectedHCP ? (
              <HCPProfileView
                key={selectedHCP.hcpId}
                profile={selectedHCP}
                inquiries={selectedHCPInquiries}
                interactions={selectedHCPInteractions}
                coordinationItems={selectedHCPCoordinationItems}
                processingInquiryIds={processingInquiryIds}
                backLabel={
                  hcpReturnContext?.view === "dashboard"
                    ? "Back to Dashboard"
                    : hcpReturnContext?.view === "medical-inquiries"
                      ? "Back to Medical Inquiries"
                      : hcpReturnContext?.view === "engagement-coordination"
                        ? hcpReturnContext.coordinationId
                          ? "Back to Coordination Details"
                          : "Back to Engagement Coordination"
                        : hcpReturnContext?.view === "review-queue"
                          ? hcpReturnContext.reviewInquiryId
                            ? "Back to Review Details"
                            : "Back to Review Queue"
                          : hcpReturnContext?.view === "audit-trail"
                            ? "Back to Audit Trail"
                            : "Back to HCP Directory"
                }
                onBack={handleBackFromHCPProfile}
                onBackToDirectory={handleBackToHCPDirectory}
                onSelectInquiry={handleSelectInquiry}
                onOpenCoordination={handleSelectCoordination}
              />
            ) : (
              <HCPDirectoryView
                hcps={hcps}
                inquiries={inquiries}
                interactions={INITIAL_MOCK_INTERACTIONS}
                globalSearchQuery={searchQuery}
                onSelectHCP={(hcpId) => handleOpenHCPProfile(hcpId)}
                onClearGlobalSearch={() => setSearchQuery("")}
              />
            ))}

          {activeView === "review-queue" &&
            (activeReviewInquiry ? (
              <ReviewDetailView
                key={activeReviewInquiry.id}
                inquiry={activeReviewInquiry}
                activeUser={activeUser}
                caseAuditEntries={activeReviewAuditEntries}
                onBackToQueue={() => setReviewInquiryId(null)}
                onOpenFullAuditTrail={handleOpenAuditTrailForInquiry}
                onOpenHCPProfile={handleOpenHCPProfile}
                onSaveDraftEdit={handleSaveDraftEdit}
                onApprove={handleApproveInquiry}
                onReject={handleRejectInquiry}
                onEscalate={handleEscalateInquiry}
                onAuthorizeRelease={handleAuthorizeRelease}
              />
            ) : (
              <ReviewQueueView
                queueInquiries={reviewQueueInquiries}
                activeUser={activeUser}
                globalSearchQuery={searchQuery}
                processingInquiryIds={processingInquiryIds}
                onOpenReview={(inquiry) => setReviewInquiryId(inquiry.id)}
                onSelectHCP={handleOpenHCPProfile}
                onClearGlobalSearch={() => setSearchQuery("")}
              />
            ))}

          {activeView === "audit-trail" && (
            <AuditTrailView
              key={`${auditFilterTarget.inquiryId}-${auditFilterTarget.hcpId}-${auditFilterTarget.nonce}`}
              entries={auditLog}
              activeUser={activeUser}
              globalSearchQuery={searchQuery}
              initialInquiryFilter={auditFilterTarget.inquiryId}
              initialHcpFilter={auditFilterTarget.hcpId}
              onSelectInquiryById={handleSelectInquiryById}
              onSelectHCPById={handleOpenHCPProfile}
              onSelectCoordinationById={handleSelectCoordinationById}
              onClearGlobalSearch={() => setSearchQuery("")}
            />
          )}
        </main>
      </div>

      {/* Inquiry Detail Slide-Over */}
      <InquiryDetailDrawer
        inquiry={selectedInquiry}
        processingState={selectedProcessingState}
        canReprocessInquiry={selectedCanReprocess}
        currentUserRole={activeUser.roleTitle}
        auditCount={selectedInquiryAuditCount}
        onClose={handleCloseDrawer}
        onReprocessInquiry={handleReprocessInquiry}
        onOpenInReviewQueue={handleOpenInReviewQueue}
        onOpenAuditTrail={handleOpenAuditTrailForInquiry}
        onOpenHCPProfile={handleOpenHCPProfile}
      />

      {/* New Inquiry Modal */}
      <NewInquiryModal
        open={newModalOpen}
        existingHCPs={hcps}
        onClose={handleCloseModal}
        onSubmit={handleAddInquiry}
      />

      {/* Propose Outreach Modal (Milestone 5) */}
      <ProposeOutreachModal
        open={proposeModalOpen}
        hcps={hcps}
        activeUser={activeUser}
        onClose={handleCloseProposeModal}
        onSubmit={handleProposeOutreach}
      />
    </div>
  );
}
