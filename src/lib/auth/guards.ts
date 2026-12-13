import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

export interface SessionContext {
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  role: UserRole | "guest";
  isAdmin: boolean;
  mode: "supabase" | "preview";
}

const PREVIEW_COOKIE_NAME = "svac_preview_admin";

declare global {
  var __svacSessionSecret: string | undefined;
  var __svacClaimedPreviewAdminHash: string | undefined;
}

function getPreviewSessionSecret(): string {
  if (process.env.PREVIEW_SESSION_SECRET) {
    return process.env.PREVIEW_SESSION_SECRET;
  }
  if (!globalThis.__svacSessionSecret) {
    globalThis.__svacSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__svacSessionSecret;
}

function hashPasscodeScrypt(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 32).toString("hex");
}

export function hasPreviewAdminPasscodeConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_PREVIEW_PASSCODE?.trim() || globalThis.__svacClaimedPreviewAdminHash
  );
}

export function claimOrVerifyPreviewAdminPasscode(
  passcode: string,
  action: "claim" | "login"
): { ok: boolean; error?: string } {
  const envPass = process.env.ADMIN_PREVIEW_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true };
    }
    return { ok: false, error: "Invalid administrator passcode." };
  }

  if (action === "claim") {
    if (globalThis.__svacClaimedPreviewAdminHash) {
      return { ok: false, error: "Preview admin passcode has already been claimed." };
    }
    if (passcode.trim().length < 6) {
      return { ok: false, error: "Choose a passcode of at least 6 characters." };
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = hashPasscodeScrypt(passcode.trim(), salt);
    globalThis.__svacClaimedPreviewAdminHash = `${salt}:${derived}`;
    return { ok: true };
  }

  if (!globalThis.__svacClaimedPreviewAdminHash) {
    return { ok: false, error: "Claim your first-run preview admin passcode first." };
  }

  const [salt, expectedHex] = globalThis.__svacClaimedPreviewAdminHash.split(":");
  const actualHex = hashPasscodeScrypt(passcode.trim(), salt);
  const a = Buffer.from(actualHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    return { ok: true };
  }
  return { ok: false, error: "Incorrect administrator passcode." };
}

export function signPreviewAdminCookieValue(): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getPreviewSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPreviewAdminCookieValue(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getPreviewSessionSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === "admin" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0].trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://");
}

export function buildPreviewAdminCookieHeader(
  token: string,
  maxAgeSeconds = 43200,
  isHttps = true
): string {
  const securityAttrs = isHttps ? "Secure; SameSite=None; Partitioned" : "SameSite=Lax";
  return `${PREVIEW_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; ${securityAttrs}`;
}

export async function getSessionContext(): Promise<SessionContext> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(PREVIEW_COOKIE_NAME)?.value;
    const isAdmin = verifyPreviewAdminCookieValue(token);
    return {
      authenticated: isAdmin,
      userId: isAdmin ? "preview-admin" : null,
      email: isAdmin ? "preview-admin@local" : null,
      fullName: isAdmin ? "Venue Administrator (Preview)" : null,
      role: isAdmin ? "admin" : "guest",
      isAdmin,
      mode: "preview",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      authenticated: false,
      userId: null,
      email: null,
      fullName: null,
      role: "guest",
      isAdmin: false,
      mode: "supabase",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      userId: null,
      email: null,
      fullName: null,
      role: "guest",
      isAdmin: false,
      mode: "supabase",
    };
  }

  const adminClient = createAdminSupabaseClient();
  let role: UserRole = "customer";
  let fullName = (user.user_metadata?.full_name as string | undefined) || "";

  if (adminClient) {
    const { data: userRow } = await adminClient
      .from("users")
      .select("role, full_name, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (userRow && userRow.is_active) {
      role = (userRow.role as UserRole) || "customer";
      fullName = userRow.full_name || fullName;
    }
  }

  return {
    authenticated: true,
    userId: user.id,
    email: user.email || null,
    fullName: fullName || user.email || null,
    role,
    isAdmin: role === "admin" || role === "super_admin",
    mode: "supabase",
  };
}

export function verifySameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export async function requireAdminSession(): Promise<SessionContext | null> {
  const session = await getSessionContext();
  if (!session.authenticated || !session.isAdmin) {
    return null;
  }
  return session;
}
