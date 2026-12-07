import { CheckCircleIcon, ShieldCheckIcon } from "@/components/icons";
import { COMPLIANCE_PRINCIPLES } from "@/data/mock-inquiries";

export function CompliancePanel() {
  return (
    <section
      aria-labelledby="compliance-panel-heading"
      className="rounded-xl border border-blue-200/80 bg-white shadow-xs"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80">
            <ShieldCheckIcon className="h-4 w-4" />
          </div>
          <div>
            <h2
              id="compliance-panel-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Compliance-first AI workflow
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
            Simulated AI &middot; Synthetic Data
          </span>
          <span className="inline-flex w-fit items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-200/70">
            Governance Principles
          </span>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 px-5 py-4 md:grid-cols-2">
        {COMPLIANCE_PRINCIPLES.map((principle) => (
          <li
            key={principle}
            className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-[13px]"
          >
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <span>{principle}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
