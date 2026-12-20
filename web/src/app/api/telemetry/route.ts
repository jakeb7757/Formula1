import fs from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

import { NextRequest, NextResponse } from "next/server";

const SAFE_KEY_RE = /^telemetry\/[a-zA-Z0-9/_.-]+\.json\.gz$/;

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key") ?? "";
  if (!SAFE_KEY_RE.test(key) || key.includes("..")) {
    return NextResponse.json(
      { error: "Invalid telemetry storage key" },
      { status: 400 },
    );
  }

  try {
    let gzBuffer: Buffer;

    const baseUrl = process.env.TELEMETRY_BASE_URL;
    if (baseUrl) {
      const targetUrl = `${baseUrl.replace(/\/+$/, "")}/${key}`;
      const upstream = await fetch(targetUrl);
      if (!upstream.ok) {
        return NextResponse.json(
          { error: "Telemetry asset not found" },
          { status: upstream.status },
        );
      }
      gzBuffer = Buffer.from(await upstream.arrayBuffer());
    } else {
      const dataDir = process.env.DATA_DIR
        ? path.resolve(process.env.DATA_DIR)
        : path.resolve(process.cwd(), "..", "data");
      const fullPath = path.resolve(dataDir, key);
      if (!fullPath.startsWith(dataDir + path.sep)) {
        return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
      }
      gzBuffer = await fs.readFile(fullPath);
    }

    const jsonText = gunzipSync(gzBuffer).toString("utf-8");
    return new NextResponse(jsonText, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return NextResponse.json(
        { error: "Telemetry asset not found" },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { error: "Failed to load telemetry asset" },
      { status: 500 },
    );
  }
}
