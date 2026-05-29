import { getCurrentUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const clientId = process.env.TEAMS_CLIENT_ID;
  if (!clientId) {
    return new NextResponse("TEAMS_CLIENT_ID not configured. Please add it to your .env file.", { status: 500 });
  }

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/integrations/teams/callback`;
  const scopes = encodeURIComponent("offline_access ChannelMessage.Send");
  
  const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&response_mode=query&scope=${scopes}&state=${state}`;

  return NextResponse.redirect(authUrl);
}
