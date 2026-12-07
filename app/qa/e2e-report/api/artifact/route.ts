import { promises as fs } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isLocalQaArtifactServingEnabled } from "@/lib/qa-e2e-report-loader";

const ALLOWED_DIR_NAMES = ["test-results", "playwright-report"] as const;

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".zip": "application/zip",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".log": "text/plain; charset=utf-8",
};

const SAFE_INLINE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".webm",
  ".mp4",
  ".json",
  ".md",
  ".txt",
  ".log",
]);

function isPathInsideDirectory(candidatePath: string, allowedDir: string): boolean {
  const normalizedDir = allowedDir.endsWith(path.sep)
    ? allowedDir
    : `${allowedDir}${path.sep}`;
  return candidatePath.startsWith(normalizedDir);
}

export async function GET(request: NextRequest) {
  if (!isLocalQaArtifactServingEnabled()) {
    return new NextResponse(null, { status: 404 });
  }

  const rawParam = request.nextUrl.searchParams.get("path");
  if (!rawParam || rawParam.includes("\0") || rawParam.includes("..")) {
    return new NextResponse("Invalid artifact path.", { status: 400 });
  }

  const normalizedRelative = rawParam.replaceAll("\\", "/").replace(/^\/+/, "");
  const projectRoot = process.cwd();
  const resolvedCandidate = path.resolve(
    /* turbopackIgnore: true */ projectRoot,
    normalizedRelative
  );

  const allowedRoots = ALLOWED_DIR_NAMES.map((dirName) =>
    path.resolve(/* turbopackIgnore: true */ projectRoot, dirName)
  );
  const matchesAllowedPrefix = allowedRoots.some((root) =>
    isPathInsideDirectory(resolvedCandidate, root)
  );

  if (!matchesAllowedPrefix) {
    return new NextResponse("Artifact path not permitted.", { status: 403 });
  }

  try {
    const realCandidate = await fs.realpath(
      /* turbopackIgnore: true */ resolvedCandidate
    );
    const realAllowedRoots: string[] = [];
    for (const root of allowedRoots) {
      try {
        realAllowedRoots.push(
          await fs.realpath(/* turbopackIgnore: true */ root)
        );
      } catch {
        // Directory may not exist yet (e.g., before first Playwright run)
      }
    }

    const isContainedRealPath = realAllowedRoots.some((realRoot) =>
      isPathInsideDirectory(realCandidate, realRoot)
    );
    if (!isContainedRealPath) {
      return new NextResponse("Artifact path not permitted.", { status: 403 });
    }

    const stat = await fs.stat(/* turbopackIgnore: true */ realCandidate);
    if (!stat.isFile()) {
      return new NextResponse("Artifact not found.", { status: 404 });
    }

    const fileBuffer = await fs.readFile(
      /* turbopackIgnore: true */ realCandidate
    );
    const ext = path.extname(realCandidate).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
    const fileName = path.basename(realCandidate);
    const disposition = SAFE_INLINE_EXTENSIONS.has(ext)
      ? "inline"
      : "attachment";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${disposition}; filename="${fileName.replaceAll('"', "")}"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse("Artifact not found.", { status: 404 });
  }
}
