import type { ComponentType, SVGProps } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  InboxIcon,
} from "@/components/icons";
import type { DemoSummaryMetric } from "@/types/inquiry";

interface SummaryCardsProps {
  metrics: readonly DemoSummaryMetric[];
  addedSessionCount: number;
}

const METRIC_VISUALS: Record<
  DemoSummaryMetric["id"],
  {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    iconBoxClass: string;
    iconClass: string;
  }
> = {
  total: {
    icon: InboxIcon,
    iconBoxClass: "bg-blue-50 ring-blue-100",
    iconClass: "text-blue-700",
  },
  pending: {
    icon: ClockIcon,
    iconBoxClass: "bg-amber-50 ring-amber-100",
    iconClass: "text-amber-700",
  },
  resolved: {
    icon: CheckCircleIcon,
    iconBoxClass: "bg-emerald-50 ring-emerald-100",
    iconClass: "text-emerald-700",
  },
  escalated: {
    icon: AlertTriangleIcon,
    iconBoxClass: "bg-rose-50 ring-rose-100",
    iconClass: "text-rose-700",
  },
};

export function SummaryCards({
  metrics,
  addedSessionCount,
}: SummaryCardsProps) {
  return (
    <section aria-label="Inquiry summary metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const visual = METRIC_VISUALS[metric.id];
          const Icon = visual.icon;
          const showSessionAdded =
            metric.id === "total" && addedSessionCount > 0;

          return (
            <div
              key={metric.id}
              className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {metric.label}
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                      {metric.value}
                    </p>
                    {showSessionAdded && (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                        +{addedSessionCount} added
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${visual.iconBoxClass}`}
                >
                  <Icon className={`h-4.5 w-4.5 ${visual.iconClass}`} />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {metric.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
