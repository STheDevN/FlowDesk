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
      new URL("/dashboard/integrations?error=confluence_not_configured", request.url)
    );
  }

  const { state } = await createOAuthChallenge("confluence");
  const redirectUri = `${getAppBaseUrl()}/api/integrations/confluence/callback`;
  const scopes = "offline_access read:space:confluence read:page:confluence write:page:confluence";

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
