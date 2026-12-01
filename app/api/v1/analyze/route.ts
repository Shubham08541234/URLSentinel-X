import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { scans, type ScanFeatures } from "@/lib/db/schema";
import { predictionProvider } from "@/lib/prediction/provider";
import { hasTrustedOrigin } from "@/lib/security";

const requestSchema = z.object({ url: z.string().trim().min(1).max(2048) });
const windows = new Map<string, { count: number; resetAt: number }>();
const suspiciousPattern =
  /(?:@|%40|%2f%2f|\\|\.zip|\.exe|\.scr|login|verify|account|update|password)/i;
const ipHost = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export async function POST(request: Request) {
  if (!hasTrustedOrigin(request))
    return NextResponse.json(
      { error: "Untrusted request origin." },
      { status: 403 },
    );
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user)
    return NextResponse.json(
      { error: "Sign in to run and save URL scans." },
      { status: 401 },
    );
  const now = Date.now();
  const quota = windows.get(session.user.id);
  if (quota && quota.resetAt > now && quota.count >= 20)
    return NextResponse.json(
      { error: "Scan limit reached. Try again in a minute." },
      { status: 429 },
    );
  windows.set(
    session.user.id,
    quota && quota.resetAt > now
      ? { count: quota.count + 1, resetAt: quota.resetAt }
      : { count: 1, resetAt: now + 60_000 },
  );
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send a valid JSON request." },
      { status: 400 },
    );
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Enter a URL under 2,048 characters." },
      { status: 400 },
    );
  let parsedUrl: URL;
  try {
    const candidate = /^https?:\/\//i.test(parsed.data.url)
      ? parsed.data.url
      : `https://${parsed.data.url}`;
    parsedUrl = new URL(candidate);
    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      !parsedUrl.hostname.includes(".") ||
      parsedUrl.username ||
      parsedUrl.password
    )
      throw new Error("invalid");
  } catch {
    return NextResponse.json(
      { error: "Enter a valid http or https web address." },
      { status: 400 },
    );
  }
  const hostname = parsedUrl.hostname.toLowerCase();
  const hostLabels = hostname.split(".");
  const features: ScanFeatures = {
    urlLength: parsed.data.url.length,
    subdomainCount: Math.max(0, hostLabels.length - 2),
    usesHttps: parsedUrl.protocol === "https:",
    containsIPAddress: ipHost.test(hostname),
    hasSuspiciousPatterns: suspiciousPattern.test(parsed.data.url),
    unusualCharacters: [
      ...new Set(
        [...parsed.data.url].filter((char) =>
          /[^a-zA-Z0-9:/?&=#._%-]/.test(char),
        ),
      ),
    ].slice(0, 12),
  };
  const url = parsedUrl.toString();
  const prediction = await predictionProvider.analyzeURL(url, features);
  const [scan] = await db
    .insert(scans)
    .values({
      id: `scan_${randomUUID()}`,
      userId: session.user.id,
      url,
      ...prediction,
      analysisStatus: "completed",
      features,
    })
    .returning();
  return NextResponse.json(scan, { status: 201 });
}
