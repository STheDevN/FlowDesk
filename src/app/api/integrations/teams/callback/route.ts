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

  const clientId = process.env.TEAMS_CLIENT_ID;
  const clientSecret = process.env.TEAMS_CLIENT_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/integrations/teams/callback`;

  try {
    const response = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId!,
        client_secret: clientSecret!,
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
          provider: "TEAMS"
        }
      },
      update: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      },
      create: {
        userId: user.id,
        provider: "TEAMS",
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      }
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=teams", request.url));
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(new URL("/dashboard/integrations?error=exchange_failed", request.url));
  }
}
