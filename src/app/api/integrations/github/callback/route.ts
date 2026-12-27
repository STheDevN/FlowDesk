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
    await consumeOAuthChallenge("github", state);
  } catch {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=invalid_oauth_state", request.url)
    );
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUri = `${getAppBaseUrl()}/api/integrations/github/callback`;

  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) throw new Error("Failed to exchange GitHub token");

    const data = await response.json();
    if (data.error || !data.access_token) {
      throw new Error(data.error_description || "GitHub OAuth error");
    }

    // Fetch GitHub account identity for display in Integrations UI
    let externalAccountId: string | null = null;
    let externalAccountName: string | null = null;
    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${data.access_token}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (userRes.ok) {
      const ghUser = await userRes.json();
      externalAccountId = ghUser.id ? String(ghUser.id) : null;
      externalAccountName = ghUser.login || null;
    }

    const { workspace } = await getActiveWorkspace(user.id);

    await saveEncryptedIntegration({
      workspaceId: workspace.id,
      userId: user.id,
      provider: "GITHUB",
      accessToken: data.access_token,
      scopes: data.scope || null,
      externalAccountId,
      externalAccountName,
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "INTEGRATION_CONNECTED",
      targetType: "INTEGRATION",
      metadata: { provider: "GITHUB", account: externalAccountName },
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=github", request.url));
  } catch (err) {
    console.error("GitHub OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=github_exchange_failed", request.url)
    );
  }
}
