import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { requireUser } from "@/lib/auth";

/* ============================================================================
 * Case content images (CR6) live version-controlled next to their case.yaml
 * under content/cases/<id>/images/*, outside Next's public/ dir (same
 * convention as the case YAML itself — reviewed via PR, not a DB blob).
 * This route is the only thing that reads them off disk for the browser.
 * ========================================================================== */

const EXT_TO_TYPE: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const SAFE_ID = /^[a-z0-9-]+$/;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ caseId: string; path: string[] }> },
) {
  await requireUser(); // case content sits behind the same auth wall as the app

  const { caseId, path } = await params;
  if (!SAFE_ID.test(caseId) || path.some((seg) => seg !== normalize(seg) || seg.includes(".."))) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const base = join(process.cwd(), "content", "cases", caseId, "images");
  const resolved = normalize(join(base, ...path));
  if (resolved !== base && !resolved.startsWith(base + sep)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const ext = resolved.split(".").pop()?.toLowerCase() ?? "";
  const contentType = EXT_TO_TYPE[ext];
  if (!contentType) return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });

  try {
    const bytes = await readFile(resolved);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
