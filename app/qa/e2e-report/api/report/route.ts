import { NextResponse } from "next/server";
import {
  isQaDashboardEnabled,
  loadLatestQaE2EDashboardData,
} from "@/lib/qa-e2e-report-loader";

export async function GET() {
  if (!isQaDashboardEnabled()) {
    return new NextResponse(null, { status: 404 });
  }

  const data = await loadLatestQaE2EDashboardData();
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
