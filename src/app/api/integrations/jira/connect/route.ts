import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createOAuthChallenge, getAppBaseUrl } from "@/lib/oauth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const clientId = process.env.ATLASSIAN_CLIENT_ID || process.env.JIRA_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=jira_not_configured", request.url)
    );
  }

  const { state } = await createOAuthChallenge("jira");
  const redirectUri = `${getAppBaseUrl()}/api/integrations/jira/callback`;
  const scopes = "offline_access read:jira-user read:jira-work write:jira-work";

  const authUrl =
    `https://auth.atlassian.com/authorize` +
    `?audience=api.atlassian.com` +
    `&client_id=${encodeURIComponent(clientId)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${encodeURIComponent(state)}` +
    `&response_type=code` +
    `&prompt=consent`;

  return NextResponse.redirect(authUrl);
}
