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
    await consumeOAuthChallenge("slack", state);
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=invalid_oauth_state", request.url)
    );
  }

  const clientId = process.env.SLACK_CLIENT_ID;
  const clientSecret = process.env.SLACK_CLIENT_SECRET;
  const redirectUri = `${getAppBaseUrl()}/api/integrations/slack/callback`;

  try {
    const response = await fetch("https://slack.com/api/oauth.v2.access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId || "",
        client_secret: clientSecret || "",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) throw new Error("Failed to exchange Slack token");

    const data = await response.json();
    if (!data.ok || !data.access_token) {
      throw new Error(data.error || "Slack OAuth error");
    }

    const webhookUrl = data.incoming_webhook?.url || null;
    const channelId = data.incoming_webhook?.channel_id || null;
    const channelName = data.incoming_webhook?.channel || null;
    const teamId = data.team?.id || null;
    const teamName = data.team?.name || null;

    const { workspace } = await getActiveWorkspace(user.id);

    await saveEncryptedIntegration({
      workspaceId: workspace.id,
      userId: user.id,
      provider: "SLACK",
      accessToken: data.access_token,
      webhookUrl,
      scopes: data.scope || null,
      workspaceExternalId: teamId,
      externalAccountName: teamName,
      metadata: {
        teamId,
        teamName,
        defaultChannelId: channelId,
        defaultChannelName: channelName,
      },
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "INTEGRATION_CONNECTED",
      targetType: "INTEGRATION",
      metadata: { provider: "SLACK", teamName, channelName },
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=slack", request.url));
  } catch (err) {
    console.error("Slack OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=slack_exchange_failed", request.url)
    );
  }
}
