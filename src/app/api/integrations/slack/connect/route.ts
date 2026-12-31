import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createOAuthChallenge, getAppBaseUrl } from "@/lib/oauth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const clientId = process.env.SLACK_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=slack_not_configured", request.url)
    );
  }

  const { state } = await createOAuthChallenge("slack");
  const redirectUri = `${getAppBaseUrl()}/api/integrations/slack/callback`;
  // Add `commands` back once the /flowdesk slash command is registered on a public HTTPS URL
  const scopes = "incoming-webhook,chat:write,channels:read";

  const authUrl =
    `https://slack.com/oauth/v2/authorize` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${encodeURIComponent(state)}`;

  return NextResponse.redirect(authUrl);
}
