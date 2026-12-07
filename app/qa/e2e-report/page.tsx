import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { QaE2EReportDashboard } from "@/components/qa/QaE2EReportDashboard";
import {
  isQaDashboardEnabled,
  loadLatestQaE2EDashboardData,
} from "@/lib/qa-e2e-report-loader";

export const metadata: Metadata = {
  title: "Playwright E2E Test Report — QA Dashboard",
  description:
    "Playwright E2E test report dashboard for the 12 mandatory MedConnect AI scenarios.",
  robots: {
    index: false,
    follow: false,
  },
};

async function QaE2EReportLoader() {
  if (process.env.NODE_ENV === "development") {
    await connection();
  }
  const initialData = await loadLatestQaE2EDashboardData();
  return <QaE2EReportDashboard initialData={initialData} />;
}

function QaReportLoadingFallback() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function QaE2EReportPage() {
  if (!isQaDashboardEnabled()) {
    notFound();
  }

  return (
    <Suspense fallback={<QaReportLoadingFallback />}>
      <QaE2EReportLoader />
    </Suspense>
  );
}
