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

  const clientId = process.env.SLACK_CLIENT_ID;
  const clientSecret = process.env.SLACK_CLIENT_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/integrations/slack/callback`;

  try {
    const response = await fetch("https://slack.com/api/oauth.v2.access", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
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
    
    if (!data.ok) {
      throw new Error(data.error || "Slack API error");
    }
    
    // Slack incoming webhooks return the webhook URL in the payload
    const webhookUrl = data.incoming_webhook?.url;
    const teamName = data.team?.name;

    await prisma.integration.upsert({
      where: {
        userId_provider: {
          userId: user.id,
          provider: "SLACK"
        }
      },
      update: {
        accessToken: data.access_token,
        webhookUrl: webhookUrl,
        workspaceId: teamName,
      },
      create: {
        userId: user.id,
        provider: "SLACK",
        accessToken: data.access_token,
        webhookUrl: webhookUrl,
        workspaceId: teamName,
      }
    });

    return NextResponse.redirect(new URL("/dashboard/integrations?success=slack", request.url));
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(new URL("/dashboard/integrations?error=exchange_failed", request.url));
  }
}
