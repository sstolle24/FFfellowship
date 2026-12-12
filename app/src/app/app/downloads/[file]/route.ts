import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getMe } from "@/lib/auth";

/** Program worksheets to print or fill in offline. Members only (approved, not locked). */
const FILES: Record<string, { name: string; type: string }> = {
  "bills-story-worksheet.doc": { name: "Bills Story Worksheet.doc", type: "application/msword" },
  "bills-story-worksheet.pdf": { name: "Bills Story Worksheet.pdf", type: "application/pdf" },
};

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const f = FILES[file];
  if (!f) return new NextResponse("Not found", { status: 404 });
  const me = await getMe();
  if (!me || me.deleted_at || me.status !== "active" || me.locked_at) return new NextResponse("Members only", { status: 403 });
  const body = await readFile(path.join(process.cwd(), "content", "downloads", file));
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": f.type,
      "Content-Disposition": `attachment; filename="${f.name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
