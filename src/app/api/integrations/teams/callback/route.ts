import { NextResponse } from "next/server";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { consumeOAuthChallenge, getAppBaseUrl } from "@/lib/oauth";
import { saveEncryptedIntegration } from "@/lib/integrations/vault";
import { logAudit } from "@/lib/audit";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(
      new URL(`/dashboard/integrations?error=${encodeURIComponent(error || "missing_code")}`, request.url)
    );
  }

  let codeVerifier: string | undefined;
  try {
    const result = await consumeOAuthChallenge("teams", state);
    codeVerifier = result.codeVerifier;
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=invalid_oauth_state", request.url)
    );
  }

  const tenant = process.env.TEAMS_TENANT_ID || "common";
  const clientId = process.env.TEAMS_CLIENT_ID;
  const clientSecret = process.env.TEAMS_CLIENT_SECRET;
  const redirectUri = `${getAppBaseUrl()}/api/integrations/teams/callback`;

  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId || "",
      client_secret: clientSecret || "",
      code,
      redirect_uri: redirectUri,
    });
    if (codeVerifier) {
      body.set("code_verifier", codeVerifier);
    }

    const response = await fetch(
      `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      }
    );

    if (!response.ok) throw new Error("Failed to exchange Teams token");

    const data = await response.json();
    if (!data.access_token) throw new Error("Missing access_token in Teams response");

    // Fetch Graph profile to show connected account name
    let externalAccountId: string | null = null;
    let externalAccountName: string | null = null;
    const meRes = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (meRes.ok) {
      const me = await meRes.json();
      externalAccountId = me.id || null;
      externalAccountName = me.displayName || me.userPrincipalName || null;
    }

    const tokenExpiresAt = data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000)
      : null;

    const { workspace } = await getActiveWorkspace(user.id);

    await saveEncryptedIntegration({
      workspaceId: workspace.id,
      userId: user.id,
      provider: "TEAMS",
      accessToken: data.access_token,
      refreshToken: data.refresh_token || null,
      tokenExpiresAt,
      scopes: data.scope || null,
      workspaceExternalId: tenant,
      externalAccountId,
      externalAccountName,
      metadata: {
        tier: "NOTIFICATION_BASELINE",
        note: "Transcript retrieval requires eligible M365 license and admin consent.",
      },
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "INTEGRATION_CONNECTED",
      targetType: "INTEGRATION",
      metadata: { provider: "TEAMS", account: externalAccountName },
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=teams", request.url));
  } catch (err) {
    console.error("Teams OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=teams_exchange_failed", request.url)
    );
  }
}
