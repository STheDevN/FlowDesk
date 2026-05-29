import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(new URL("/dashboard/integrations?error=" + (error || "missing_code"), request.url));
  }

  const clientId = process.env.JIRA_CLIENT_ID;
  const clientSecret = process.env.JIRA_CLIENT_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/integrations/jira/callback`;

  try {
    const response = await fetch("https://auth.atlassian.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to exchange token");
    }

    const data = await response.json();
    
    await prisma.integration.upsert({
      where: {
        userId_provider: {
          userId: user.id,
          provider: "JIRA"
        }
      },
      update: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      },
      create: {
        userId: user.id,
        provider: "JIRA",
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      }
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=jira", request.url));
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(new URL("/dashboard/integrations?error=exchange_failed", request.url));
  }
}
