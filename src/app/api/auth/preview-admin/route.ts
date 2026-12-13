import { NextResponse } from "next/server";
import {
  buildPreviewAdminCookieHeader,
  claimOrVerifyPreviewAdminPasscode,
  getSessionContext,
  hasPreviewAdminPasscodeConfigured,
  isHttpsRequest,
  signPreviewAdminCookieValue,
  verifySameOriginRequest,
} from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  const session = await getSessionContext();
  return NextResponse.json({
    mode: isSupabaseConfigured() ? "supabase" : "preview",
    isAdmin: session.isAdmin,
    passcodeConfigured: hasPreviewAdminPasscodeConfigured(),
    envOverrideActive: Boolean(process.env.ADMIN_PREVIEW_PASSCODE?.trim()),
  });
}

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase Auth is active. Sign in via /login with an admin account." },
      { status: 400 }
    );
  }

  const https = isHttpsRequest(request);
  const body = (await request.json().catch(() => ({}))) as {
    action?: "claim" | "login" | "logout";
    passcode?: string;
  };

  if (body.action === "logout") {
    return NextResponse.json(
      { ok: true },
      {
        headers: {
          "Set-Cookie": buildPreviewAdminCookieHeader("", 0, https),
        },
      }
    );
  }

  const action = body.action === "claim" ? "claim" : "login";
  const result = claimOrVerifyPreviewAdminPasscode(body.passcode || "", action);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  const token = signPreviewAdminCookieValue();
  return NextResponse.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": buildPreviewAdminCookieHeader(token, 43200, https),
      },
    }
  );
}
