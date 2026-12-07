"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { CloseIcon, ShieldCheckIcon } from "@/components/icons";
import { ConsentStatusBadge } from "@/components/dashboard/StatusBadges";
import { CONTENT_VALIDATION_REFERENCE_DATE } from "@/data/approved-content";
import { INTERACTION_CHANNELS, isInteractionChannel } from "@/data/mock-hcps";
import { DEMO_PRODUCTS } from "@/data/mock-inquiries";
import type {
  OutreachActivityType,
  ProposeOutreachInput,
} from "@/types/coordination";
import type { HCPProfile, InteractionChannel } from "@/types/hcp";
import type { DemoUserProfile } from "@/types/inquiry";

interface ProposeOutreachModalProps {
  open: boolean;
  hcps: readonly HCPProfile[];
  activeUser: DemoUserProfile;
  onClose: () => void;
  onSubmit: (input: ProposeOutreachInput) => void;
}

const ACTIVITY_TYPES: readonly OutreachActivityType[] = [
  "Promotional",
  "Non-promotional (Medical / Operational)",
];

function isOutreachActivityType(value: string): value is OutreachActivityType {
  return (ACTIVITY_TYPES as readonly string[]).includes(value);
}

const DEFAULT_TEAM_BY_CHANNEL: Record<InteractionChannel, string> = {
  "Field force CRM": "Regional Commercial Field Force",
  "Contact centre": "HCP Contact Centre Operations",
  "Web portal": "Medical Portal Engagement Team",
  "Marketing automation": "Commercial Marketing Automation",
};

export function ProposeOutreachModal({
  open,
  hcps,
  activeUser,
  onClose,
  onSubmit,
}: ProposeOutreachModalProps) {
  const [hcpId, setHcpId] = useState(hcps[0]?.hcpId ?? "");
  const [productName, setProductName] = useState(DEMO_PRODUCTS[0]);
  const [topic, setTopic] = useState("Dosage clarification");
  const [proposedChannel, setProposedChannel] = useState<InteractionChannel>(
    "Marketing automation"
  );
  const [proposingTeam, setProposingTeam] = useState(
    DEFAULT_TEAM_BY_CHANNEL["Marketing automation"]
  );
  const [activityType, setActivityType] =
    useState<OutreachActivityType>("Promotional");
  const [plannedDate, setPlannedDate] = useState("2026-12-08");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedHcp = useMemo(
    () => hcps.find((h) => h.hcpId === hcpId) ?? hcps[0],
    [hcps, hcpId]
  );

  const handleClose = useCallback(() => {
    setError(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  if (!open) return null;

  function handleChannelChange(nextChannel: InteractionChannel) {
    setProposedChannel(nextChannel);
    setProposingTeam(DEFAULT_TEAM_BY_CHANNEL[nextChannel]);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const effectiveHcpId = selectedHcp?.hcpId ?? hcpId;
    if (!effectiveHcpId || !topic.trim() || !summary.trim() || !proposingTeam.trim()) {
      setError("Please fill in the topic, proposing team, and outreach summary.");
      return;
    }

    onSubmit({
      hcpId: effectiveHcpId,
      productName,
      topic: topic.trim(),
      proposedChannel,
      proposingTeam: proposingTeam.trim(),
      activityType,
      plannedDate: plannedDate || CONTENT_VALIDATION_REFERENCE_DATE,
      summary: summary.trim(),
    });

    setSummary("");
    setError(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="propose-outreach-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={handleClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="propose-outreach-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Propose HCP Outreach Action
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Proposing as <strong>{activeUser.roleTitle}</strong>. Every
              proposal is automatically checked for overlapping outreach,
              consent, and country restrictions &mdash; never sent
              automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close propose outreach modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <CloseIcon className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* HCP Selection */}
          <div>
            <label
              htmlFor="propose-hcp-select"
              className="block text-xs font-semibold text-slate-800"
            >
              Target Healthcare Professional (Synthetic)
            </label>
            <select
              id="propose-hcp-select"
              value={selectedHcp?.hcpId ?? ""}
              onChange={(e) => setHcpId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              {hcps.map((hcp) => (
                <option key={hcp.hcpId} value={hcp.hcpId}>
                  {hcp.fullName} ({hcp.hcpId}) — {hcp.specialty}, {hcp.country}
                </option>
              ))}
            </select>
            {selectedHcp && (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px]">
                <ConsentStatusBadge
                  status={selectedHcp.compliance.consentStatus}
                />
                <span className="text-slate-600">
                  Preferred: {selectedHcp.compliance.preferredChannel}
                </span>
              </div>
            )}
          </div>

          {/* Product & Topic */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="propose-product-select"
                className="block text-xs font-semibold text-slate-800"
              >
                Product
              </label>
              <select
                id="propose-product-select"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {DEMO_PRODUCTS.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="propose-topic-input"
                className="block text-xs font-semibold text-slate-800"
              >
                Engagement Topic
              </label>
              <input
                id="propose-topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Dosage clarification, Outpatient dosing"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {/* Channel & Activity Type */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="propose-channel-select"
                className="block text-xs font-semibold text-slate-800"
              >
                Proposed Channel
              </label>
              <select
                id="propose-channel-select"
                value={proposedChannel}
                onChange={(e) => {
                  if (isInteractionChannel(e.target.value)) {
                    handleChannelChange(e.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {INTERACTION_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="propose-activity-select"
                className="block text-xs font-semibold text-slate-800"
              >
                Activity Classification
              </label>
              <select
                id="propose-activity-select"
                value={activityType}
                onChange={(e) => {
                  if (isOutreachActivityType(e.target.value)) {
                    setActivityType(e.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {ACTIVITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Proposing Team & Planned Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="propose-team-input"
                className="block text-xs font-semibold text-slate-800"
              >
                Proposing Team
              </label>
              <input
                id="propose-team-input"
                type="text"
                value={proposingTeam}
                onChange={(e) => setProposingTeam(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="propose-date-input"
                className="block text-xs font-semibold text-slate-800"
              >
                Planned Date
              </label>
              <input
                id="propose-date-input"
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {/* Outreach Summary */}
          <div>
            <label
              htmlFor="propose-summary-textarea"
              className="block text-xs font-semibold text-slate-800"
            >
              Proposed Outreach Summary <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="propose-summary-textarea"
              rows={3}
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Describe the intended outreach purpose, materials, or follow-up scope..."
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {error}
            </p>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3 py-2 text-[11px] text-slate-700">
            <ShieldCheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
            <span>
              Submitting creates a synthetic coordination proposal and runs
              deterministic conflict and compliance checks. No external message
              or call is sent.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-800"
            >
              Evaluate &amp; Submit Proposal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
