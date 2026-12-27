import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createOAuthChallenge, getAppBaseUrl } from "@/lib/oauth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const clientId = process.env.TEAMS_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=teams_not_configured", request.url)
    );
  }

  const tenant = process.env.TEAMS_TENANT_ID || "common";
  const { state, codeChallenge } = await createOAuthChallenge("teams", { usePkce: true });
  const redirectUri = `${getAppBaseUrl()}/api/integrations/teams/callback`;

  // Tier A baseline scopes (channel notifications); transcript scopes require eligible M365 license & tenant consent
  const scopes =
    "offline_access User.Read Team.ReadBasic.All Channel.ReadBasic.All ChannelMessage.Send";

  const authUrl =
    `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&response_type=code` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_mode=query` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${encodeURIComponent(state)}` +
    `&code_challenge=${encodeURIComponent(codeChallenge || "")}` +
    `&code_challenge_method=S256`;

  return NextResponse.redirect(authUrl);
}
