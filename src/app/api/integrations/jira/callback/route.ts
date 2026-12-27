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

  try {
    await consumeOAuthChallenge("jira", state);
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=invalid_oauth_state", request.url)
    );
  }

  const clientId = process.env.ATLASSIAN_CLIENT_ID || process.env.JIRA_CLIENT_ID;
  const clientSecret = process.env.ATLASSIAN_CLIENT_SECRET || process.env.JIRA_CLIENT_SECRET;
  const redirectUri = `${getAppBaseUrl()}/api/integrations/jira/callback`;

  try {
    const response = await fetch("https://auth.atlassian.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) throw new Error("Failed to exchange Jira token");

    const data = await response.json();
    if (!data.access_token) throw new Error("Missing access_token in Jira response");

    // Discover Atlassian cloudId & site URL (required for all Jira REST API v3 calls)
    let cloudId: string | null = null;
    let siteUrl: string | null = null;
    let siteName: string | null = null;
    const resourcesRes = await fetch("https://api.atlassian.com/oauth/token/accessible-resources", {
      headers: { Authorization: `Bearer ${data.access_token}`, Accept: "application/json" },
    });
    if (resourcesRes.ok) {
      const resources = (await resourcesRes.json()) as Array<{
        id: string;
        name: string;
        url: string;
      }>;
      if (resources.length > 0) {
        cloudId = resources[0].id;
        siteUrl = resources[0].url;
        siteName = resources[0].name;
      }
    }

    const tokenExpiresAt = data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000)
      : null;

    const { workspace } = await getActiveWorkspace(user.id);

    await saveEncryptedIntegration({
      workspaceId: workspace.id,
      userId: user.id,
      provider: "JIRA",
      accessToken: data.access_token,
      refreshToken: data.refresh_token || null,
      tokenExpiresAt,
      scopes: data.scope || null,
      workspaceExternalId: cloudId,
      externalAccountName: siteName,
      metadata: siteUrl ? { siteUrl, siteName } : undefined,
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "INTEGRATION_CONNECTED",
      targetType: "INTEGRATION",
      metadata: { provider: "JIRA", cloudId, siteName },
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=jira", request.url));
  } catch (err) {
    console.error("Jira OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=jira_exchange_failed", request.url)
    );
  }
}
