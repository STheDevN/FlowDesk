import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createOAuthChallenge, getAppBaseUrl } from "@/lib/oauth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/dashboard/integrations?error=github_not_configured", request.url)
    );
  }

  const { searchParams } = new URL(request.url);
  const includePrivate = searchParams.get("private") === "1";

  const { state } = await createOAuthChallenge("github");
  const redirectUri = `${getAppBaseUrl()}/api/integrations/github/callback`;
  const scopes = includePrivate ? "read:user repo" : "read:user public_repo";

  const authUrl =
    `https://github.com/login/oauth/authorize` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${encodeURIComponent(state)}`;

  return NextResponse.redirect(authUrl);
}
