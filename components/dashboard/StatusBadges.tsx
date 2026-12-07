import { LoaderSpinnerIcon } from "@/components/icons";
import { isCoordinationStatus } from "@/data/mock-coordination";
import type {
  ConflictRiskLevel,
  CoordinationStatus,
  NextBestActionType,
  OutreachActivityType,
} from "@/types/coordination";
import type {
  ConsentStatus,
  HCPProfileStatus,
  InteractionChannel,
} from "@/types/hcp";
import type {
  AuditActorType,
  AuditEventType,
  AuditStatusValue,
  ClassificationCategory,
  ContentApprovalStatus,
  ContentValidationStatus,
  DraftGovernanceStatus,
  InquiryPriority,
  InquiryStatus,
  WorkflowStageActor,
  WorkflowStageStatus,
} from "@/types/inquiry";

const STATUS_STYLES: Record<InquiryStatus, { badge: string; dot: string }> = {
  New: {
    badge: "bg-sky-50 text-sky-700 ring-sky-200/80",
    dot: "bg-sky-500",
  },
  "AI Draft Ready": {
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    dot: "bg-indigo-500",
  },
  "Pending Medical Review": {
    badge: "bg-amber-50 text-amber-800 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  "Approved – Ready for Release": {
    badge: "bg-teal-50 text-teal-800 ring-teal-200/80",
    dot: "bg-teal-500",
  },
  "Draft Rejected": {
    badge: "bg-orange-50 text-orange-800 ring-orange-200/80",
    dot: "bg-orange-500",
  },
  Escalated: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  Resolved: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
};

const DRAFT_STATUS_STYLES: Record<DraftGovernanceStatus, string> = {
  "AI Draft – Unapproved":
    "bg-indigo-50 text-indigo-800 ring-indigo-200/80",
  "Approved – Ready for Release":
    "bg-teal-50 text-teal-800 ring-teal-200/80",
  Rejected: "bg-orange-50 text-orange-800 ring-orange-200/80",
  "Released (Simulated)":
    "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
};

const AUDIT_EVENT_STYLES: Record<AuditEventType, string> = {
  "Inquiry submitted": "bg-sky-50 text-sky-800 ring-sky-200/80",
  "AI classification completed": "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "Content retrieved and validated":
    "bg-blue-50 text-blue-700 ring-blue-200/80",
  "Workflow routing decision": "bg-violet-50 text-violet-700 ring-violet-200/80",
  "Reviewer assigned": "bg-slate-100 text-slate-700 ring-slate-200/80",
  "Draft edited": "bg-amber-50 text-amber-800 ring-amber-200/80",
  "Response approved": "bg-teal-50 text-teal-800 ring-teal-200/80",
  "Draft rejected": "bg-orange-50 text-orange-800 ring-orange-200/80",
  "Inquiry escalated": "bg-rose-50 text-rose-700 ring-rose-200/80",
  "Final release authorization":
    "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  "Inquiry re-processed": "bg-indigo-50 text-indigo-800 ring-indigo-200/80",
  "Coordination recommendation generated":
    "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "Conflict detected": "bg-amber-50 text-amber-900 ring-amber-200/80",
  "Supporting evidence inspected":
    "bg-slate-100 text-slate-700 ring-slate-200/80",
  "Recommendation approved":
    "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  "Recommendation rejected":
    "bg-orange-50 text-orange-800 ring-orange-200/80",
  "Recommendation deferred": "bg-sky-50 text-sky-800 ring-sky-200/80",
  "Medical Affairs review requested":
    "bg-violet-50 text-violet-800 ring-violet-200/80",
  "Compliance restriction triggered":
    "bg-rose-50 text-rose-800 ring-rose-200/80",
};

const AUDIT_ACTOR_STYLES: Record<AuditActorType, string> = {
  System: "bg-slate-100 text-slate-700 ring-slate-200/80",
  "Simulated AI": "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "Human Reviewer": "bg-teal-50 text-teal-800 ring-teal-200/80",
};

const PRIORITY_STYLES: Record<InquiryPriority, { badge: string; dot: string }> = {
  High: {
    badge: "bg-rose-50/70 text-rose-700 ring-rose-200/70",
    dot: "bg-rose-500",
  },
  Medium: {
    badge: "bg-amber-50/70 text-amber-800 ring-amber-200/70",
    dot: "bg-amber-500",
  },
  Low: {
    badge: "bg-slate-100/80 text-slate-600 ring-slate-200/80",
    dot: "bg-slate-400",
  },
};

const WORKFLOW_STAGE_STATUS_STYLES: Record<
  WorkflowStageStatus,
  { badge: string; dot: string }
> = {
  Completed: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  "In Progress": {
    badge: "bg-blue-50 text-blue-700 ring-blue-200/80",
    dot: "bg-blue-500",
  },
  Pending: {
    badge: "bg-amber-50 text-amber-800 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  Blocked: {
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  "Not Started": {
    badge: "bg-slate-100 text-slate-600 ring-slate-200/80",
    dot: "bg-slate-400",
  },
};

const WORKFLOW_ACTOR_STYLES: Record<WorkflowStageActor, string> = {
  "System Intake": "bg-slate-100 text-slate-700 ring-slate-200/80",
  "Simulated AI": "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "Human Review": "bg-teal-50 text-teal-800 ring-teal-200/80",
};

const CLASSIFICATION_CATEGORY_STYLES: Record<ClassificationCategory, string> = {
  "Dosage clarification": "bg-blue-50 text-blue-700 ring-blue-200/80",
  "Product safety": "bg-rose-50 text-rose-700 ring-rose-200/80",
  "Drug interaction": "bg-amber-50 text-amber-800 ring-amber-200/80",
  "Storage information": "bg-teal-50 text-teal-800 ring-teal-200/80",
  "Clinical evidence": "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  Other: "bg-slate-100 text-slate-700 ring-slate-200/80",
};

const CONTENT_VALIDATION_STYLES: Record<
  ContentValidationStatus,
  { badge: string; dot: string }
> = {
  Validated: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  "Partial / Scope Review Required": {
    badge: "bg-amber-50 text-amber-800 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  "No Valid Approved Content": {
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
};

const DOCUMENT_APPROVAL_STYLES: Record<ContentApprovalStatus, string> = {
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  "Pending Approval": "bg-amber-50 text-amber-800 ring-amber-200/80",
  Draft: "bg-slate-100 text-slate-700 ring-slate-200/80",
  Expired: "bg-rose-50 text-rose-700 ring-rose-200/80",
  Superseded: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

const HCP_STATUS_STYLES: Record<
  HCPProfileStatus,
  { badge: string; dot: string }
> = {
  Active: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  "Active – Restricted Outreach": {
    badge: "bg-amber-50 text-amber-800 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  Inactive: {
    badge: "bg-slate-100 text-slate-600 ring-slate-200/80",
    dot: "bg-slate-400",
  },
};

const INTERACTION_CHANNEL_STYLES: Record<InteractionChannel, string> = {
  "Field force CRM": "bg-blue-50 text-blue-700 ring-blue-200/80",
  "Contact centre": "bg-teal-50 text-teal-800 ring-teal-200/80",
  "Web portal": "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  "Marketing automation": "bg-violet-50 text-violet-700 ring-violet-200/80",
};

const CONSENT_STATUS_STYLES: Record<
  ConsentStatus,
  { badge: string; dot: string }
> = {
  "Opt-In Confirmed": {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  "Limited Consent (Medical Portal Only)": {
    badge: "bg-blue-50 text-blue-800 ring-blue-200/80",
    dot: "bg-blue-500",
  },
  "Consent Pending Verification": {
    badge: "bg-amber-50 text-amber-900 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  "Opted Out – Promotional": {
    badge: "bg-rose-50 text-rose-800 ring-rose-200/80",
    dot: "bg-rose-500",
  },
};

export function StatusBadge({ status }: { status: InquiryStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function ProcessingStatusBadge({
  label = "Processing...",
}: {
  label?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
      <LoaderSpinnerIcon className="h-3 w-3 animate-spin text-indigo-600 motion-reduce:animate-none" />
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: InquiryPriority }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {priority}
    </span>
  );
}

export function WorkflowStageStatusBadge({
  status,
}: {
  status: WorkflowStageStatus;
}) {
  const style = WORKFLOW_STAGE_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function WorkflowActorBadge({ actor }: { actor: WorkflowStageActor }) {
  const style = WORKFLOW_ACTOR_STYLES[actor];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ring-1 ring-inset ${style}`}
    >
      {actor}
    </span>
  );
}

export function ClassificationCategoryBadge({
  category,
}: {
  category: ClassificationCategory;
}) {
  const style = CLASSIFICATION_CATEGORY_STYLES[category];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style}`}
    >
      {category}
    </span>
  );
}

export function ContentValidationBadge({
  status,
}: {
  status: ContentValidationStatus;
}) {
  const style = CONTENT_VALIDATION_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function DocumentApprovalBadge({
  status,
}: {
  status: ContentApprovalStatus;
}) {
  const style = DOCUMENT_APPROVAL_STYLES[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}

export function DraftGovernanceBadge({
  status,
}: {
  status: DraftGovernanceStatus;
}) {
  const style = DRAFT_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}

export function AuditEventBadge({ event }: { event: AuditEventType }) {
  const style = AUDIT_EVENT_STYLES[event];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style}`}
    >
      {event}
    </span>
  );
}

export function AuditActorTypeBadge({
  actorType,
}: {
  actorType: AuditActorType;
}) {
  const style = AUDIT_ACTOR_STYLES[actorType];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${style}`}
    >
      {actorType}
    </span>
  );
}

export function HCPStatusBadge({ status }: { status: HCPProfileStatus }) {
  const style = HCP_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function InteractionChannelBadge({
  channel,
}: {
  channel: InteractionChannel;
}) {
  const style = INTERACTION_CHANNEL_STYLES[channel];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style}`}
    >
      {channel}
    </span>
  );
}

export function ConsentStatusBadge({ status }: { status: ConsentStatus }) {
  const style = CONSENT_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

const COORDINATION_STATUS_STYLES: Record<
  CoordinationStatus,
  { badge: string; dot: string }
> = {
  "Pending Decision": {
    badge: "bg-sky-50 text-sky-800 ring-sky-200/80",
    dot: "bg-sky-500",
  },
  "Conflict Flagged": {
    badge: "bg-amber-50 text-amber-900 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  "Compliance Blocked": {
    badge: "bg-rose-50 text-rose-800 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  "Medical Affairs Review Requested": {
    badge: "bg-violet-50 text-violet-800 ring-violet-200/80",
    dot: "bg-violet-500",
  },
  Approved: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  Rejected: {
    badge: "bg-orange-50 text-orange-800 ring-orange-200/80",
    dot: "bg-orange-500",
  },
  Deferred: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200/80",
    dot: "bg-slate-400",
  },
};

const CONFLICT_RISK_STYLES: Record<
  ConflictRiskLevel,
  { badge: string; dot: string }
> = {
  High: {
    badge: "bg-rose-50 text-rose-800 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  Medium: {
    badge: "bg-amber-50 text-amber-900 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  Low: {
    badge: "bg-blue-50 text-blue-700 ring-blue-200/80",
    dot: "bg-blue-500",
  },
  None: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
};

const NEXT_BEST_ACTION_STYLES: Record<NextBestActionType, string> = {
  "Contact HCP": "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
  "Wait before contacting": "bg-amber-50 text-amber-900 ring-amber-200/80",
  "Follow up on an existing interaction":
    "bg-blue-50 text-blue-800 ring-blue-200/80",
  "Route to Medical Affairs":
    "bg-violet-50 text-violet-800 ring-violet-200/80",
  "Review communication consent": "bg-rose-50 text-rose-800 ring-rose-200/80",
  "No action required": "bg-slate-100 text-slate-700 ring-slate-200/80",
};

export function CoordinationStatusBadge({
  status,
}: {
  status: CoordinationStatus;
}) {
  const style = COORDINATION_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function ConflictRiskBadge({ risk }: { risk: ConflictRiskLevel }) {
  const style = CONFLICT_RISK_STYLES[risk];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {risk === "None" ? "No Conflict" : `${risk} Risk`}
    </span>
  );
}

export function NextBestActionBadge({
  action,
}: {
  action: NextBestActionType;
}) {
  const style = NEXT_BEST_ACTION_STYLES[action];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style}`}
    >
      {action}
    </span>
  );
}

export function OutreachActivityTypeBadge({
  activityType,
}: {
  activityType: OutreachActivityType;
}) {
  const isPromo = activityType === "Promotional";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
        isPromo
          ? "bg-amber-50 text-amber-900 ring-amber-200/80"
          : "bg-teal-50 text-teal-800 ring-teal-200/80"
      }`}
    >
      {activityType}
    </span>
  );
}

export function AuditStatusBadge({ status }: { status: AuditStatusValue }) {
  if (isCoordinationStatus(status)) {
    return <CoordinationStatusBadge status={status} />;
  }
  return <StatusBadge status={status} />;
}
