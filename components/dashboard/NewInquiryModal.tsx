"use client";

import { useCallback, useEffect, useState } from "react";
import { CloseIcon, ShieldCheckIcon } from "@/components/icons";
import {
  DEMO_COUNTRIES,
  DEMO_PRODUCTS,
  DEMO_SPECIALTIES,
  INQUIRY_CHANNELS,
  INQUIRY_PRIORITIES,
  INQUIRY_TOPICS,
  isInquiryChannel,
  isInquiryPriority,
  isInquiryTopic,
} from "@/data/mock-inquiries";
import type { HCPProfile } from "@/types/hcp";
import type { NewInquiryInput } from "@/types/inquiry";

interface NewInquiryModalProps {
  open: boolean;
  existingHCPs?: readonly HCPProfile[];
  onClose: () => void;
  onSubmit: (input: NewInquiryInput) => void;
}

const INITIAL_FORM_STATE: NewInquiryInput = {
  hcpName: "",
  specialty: DEMO_SPECIALTIES[0],
  country: DEMO_COUNTRIES[0],
  productName: DEMO_PRODUCTS[0],
  topic: INQUIRY_TOPICS[0],
  priority: "Medium",
  channel: "Medical Portal",
  questionSummary: "",
};

export function NewInquiryModal({
  open,
  existingHCPs = [],
  onClose,
  onSubmit,
}: NewInquiryModalProps) {
  const [form, setForm] = useState<NewInquiryInput>(INITIAL_FORM_STATE);
  const [error, setError] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setForm(INITIAL_FORM_STATE);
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = form.hcpName.trim();
    if (!trimmedName) {
      setError("Please enter the Healthcare Professional's name.");
      return;
    }

    const trimmedSummary = form.questionSummary.trim();
    onSubmit({
      ...form,
      hcpName: trimmedName,
      questionSummary:
        trimmedSummary ||
        `${form.topic} regarding ${form.productName} submitted by ${trimmedName} (${form.specialty}).`,
    });

    setForm(INITIAL_FORM_STATE);
    setError(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-inquiry-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={handleClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex shrink-0 items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="new-inquiry-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Log New Medical Inquiry
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Submits a simulated HCP inquiry and automatically runs AI
              classification, approved content validation, and compliance
              routing.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto px-6 py-5"
        >
          {/* HCP Name */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="hcp-name"
                className="block text-xs font-medium text-slate-700"
              >
                HCP Name <span className="text-rose-600">*</span>
              </label>
              {existingHCPs.length > 0 && (
                <select
                  aria-label="Link existing HCP from directory (optional)"
                  value={form.hcpId ?? ""}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    if (!selectedId) {
                      setForm((prev) => ({ ...prev, hcpId: undefined }));
                      return;
                    }
                    const matched = existingHCPs.find(
                      (item) => item.hcpId === selectedId
                    );
                    if (matched) {
                      setForm((prev) => ({
                        ...prev,
                        hcpId: matched.hcpId,
                        hcpName: matched.fullName,
                        specialty: matched.specialty,
                        country: matched.country,
                      }));
                      if (error) setError(null);
                    }
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Quick-fill existing HCP (optional)</option>
                  {existingHCPs.map((hcp) => (
                    <option key={hcp.hcpId} value={hcp.hcpId}>
                      {hcp.fullName} ({hcp.hcpId})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <input
              id="hcp-name"
              type="text"
              value={form.hcpName}
              onChange={(e) => {
                const value = e.target.value;
                const matched = existingHCPs.find(
                  (item) =>
                    item.fullName.toLowerCase() === value.trim().toLowerCase()
                );
                setForm((prev) => ({
                  ...prev,
                  hcpName: value,
                  hcpId: matched?.hcpId,
                }));
                if (error) setError(null);
              }}
              placeholder="e.g., Dr. Elena Rostova"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "hcp-name-error" : undefined}
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            {form.hcpId && (
              <p className="mt-1 text-[11px] font-medium text-blue-700">
                Linked to existing HCP 360° profile:{" "}
                <span className="font-mono">{form.hcpId}</span>
              </p>
            )}
            {error && (
              <p
                id="hcp-name-error"
                className="mt-1 text-xs font-medium text-rose-600"
              >
                {error}
              </p>
            )}
          </div>

          {/* Specialty & Country */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hcp-specialty"
                className="block text-xs font-medium text-slate-700"
              >
                Specialty
              </label>
              <select
                id="hcp-specialty"
                value={form.specialty}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, specialty: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {DEMO_SPECIALTIES.map((specialty) => (
                  <option key={specialty} value={specialty}>
                    {specialty}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="hcp-country"
                className="block text-xs font-medium text-slate-700"
              >
                Country
              </label>
              <select
                id="hcp-country"
                value={form.country}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, country: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {DEMO_COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Product & Topic */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inquiry-product"
                className="block text-xs font-medium text-slate-700"
              >
                Product (Demo)
              </label>
              <select
                id="inquiry-product"
                value={form.productName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, productName: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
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
                htmlFor="inquiry-topic"
                className="block text-xs font-medium text-slate-700"
              >
                Inquiry Topic
              </label>
              <select
                id="inquiry-topic"
                value={form.topic}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isInquiryTopic(value)) {
                    setForm((prev) => ({ ...prev, topic: value }));
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {INQUIRY_TOPICS.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Priority & Channel */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="inquiry-priority"
                className="block text-xs font-medium text-slate-700"
              >
                Priority
              </label>
              <select
                id="inquiry-priority"
                value={form.priority}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isInquiryPriority(value)) {
                    setForm((prev) => ({ ...prev, priority: value }));
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {INQUIRY_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inquiry-channel"
                className="block text-xs font-medium text-slate-700"
              >
                Channel
              </label>
              <select
                id="inquiry-channel"
                value={form.channel}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isInquiryChannel(value)) {
                    setForm((prev) => ({ ...prev, channel: value }));
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {INQUIRY_CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Question summary */}
          <div>
            <label
              htmlFor="inquiry-summary"
              className="block text-xs font-medium text-slate-700"
            >
              Inquiry Summary{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="inquiry-summary"
              rows={3}
              value={form.questionSummary}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  questionSummary: e.target.value,
                }))
              }
              placeholder="Briefly describe the medical or product question..."
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          {/* Automatic processing & compliance guardrail notice */}
          <div className="flex items-start gap-2 rounded-lg border border-blue-200/80 bg-blue-50/60 px-3 py-2.5 text-[11px] leading-relaxed text-slate-700">
            <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>
              Upon submission, simulated AI will automatically classify this
              inquiry, retrieve and validate approved content, and determine
              compliance routing. Responses are never automatically approved or
              sent.
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              Submit Inquiry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
