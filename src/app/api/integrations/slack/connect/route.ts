import { getCurrentUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const clientId = process.env.SLACK_CLIENT_ID;
  if (!clientId) {
    return new NextResponse("SLACK_CLIENT_ID not configured. Please add it to your .env file.", { status: 500 });
  }

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/integrations/slack/callback`;
  
  // Scopes needed for Slack incoming webhooks
  const scopes = encodeURIComponent("incoming-webhook");
  
  const authUrl = `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}`;

  return NextResponse.redirect(authUrl);
}
