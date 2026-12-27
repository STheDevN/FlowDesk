import { getValidAccessToken } from "@/lib/integrations/vault";

export interface TeamsTeamSummary {
  id: string;
  displayName: string;
}

export interface TeamsChannelSummary {
  id: string;
  displayName: string;
}

export interface TeamsMetadata {
  defaultTeamId?: string;
  defaultTeamName?: string;
  defaultChannelId?: string;
  defaultChannelName?: string;
  tier?: string;
  note?: string;
}

export function getTeamsMetadata(raw: unknown): TeamsMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  return {
    defaultTeamId: typeof obj.defaultTeamId === "string" ? obj.defaultTeamId : undefined,
    defaultTeamName: typeof obj.defaultTeamName === "string" ? obj.defaultTeamName : undefined,
    defaultChannelId:
      typeof obj.defaultChannelId === "string" ? obj.defaultChannelId : undefined,
    defaultChannelName:
      typeof obj.defaultChannelName === "string" ? obj.defaultChannelName : undefined,
    tier: typeof obj.tier === "string" ? obj.tier : undefined,
    note: typeof obj.note === "string" ? obj.note : undefined,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function graphHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function handleGraphError(res: Response, action: string): Promise<never> {
  if (res.status === 401) {
    throw new Error("Microsoft Teams session expired. Please reconnect Teams in Integrations.");
  }
  if (res.status === 403) {
    throw new Error(
      `Microsoft Graph denied access for ${action} (403). Your tenant/account may require admin consent or an eligible Microsoft 365 license.`
    );
  }
  const body = await res.text().catch(() => "");
  throw new Error(`Microsoft Teams ${action} failed (${res.status}): ${body.slice(0, 240)}`);
}

/**
 * Tier A: Lists Teams joined by the signed-in account.
 */
export async function listJoinedTeams(workspaceId: string): Promise<TeamsTeamSummary[]> {
  const { token } = await getValidAccessToken(workspaceId, "TEAMS");

  const res = await fetch("https://graph.microsoft.com/v1.0/me/joinedTeams", {
    headers: graphHeaders(token),
    cache: "no-store",
  });

  if (!res.ok) await handleGraphError(res, "listing joined Teams");

  const data = (await res.json()) as {
    value?: Array<{ id: string; displayName: string }>;
  };

  return (data.value || []).map((t) => ({
    id: t.id,
    displayName: t.displayName,
  }));
}

/**
 * Tier A: Lists channels inside a Microsoft Team.
 */
export async function listTeamChannels(
  workspaceId: string,
  teamId: string
): Promise<TeamsChannelSummary[]> {
  const { token } = await getValidAccessToken(workspaceId, "TEAMS");

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/teams/${encodeURIComponent(teamId)}/channels`,
    { headers: graphHeaders(token), cache: "no-store" }
  );

  if (!res.ok) await handleGraphError(res, "listing channels");

  const data = (await res.json()) as {
    value?: Array<{ id: string; displayName: string }>;
  };

  return (data.value || []).map((c) => ({
    id: c.id,
    displayName: c.displayName,
  }));
}

/**
 * Tier A: Sends an HTML-escaped notification card/message to a Teams channel.
 */
export async function sendTeamsChannelMessage(
  workspaceId: string,
  input: {
    teamId?: string;
    channelId?: string;
    heading?: string;
    body: string;
  }
): Promise<{ messageId: string; webUrl: string | null }> {
  const { token, integration } = await getValidAccessToken(workspaceId, "TEAMS");
  const meta = getTeamsMetadata(integration?.metadata);

  const teamId = input.teamId || meta.defaultTeamId;
  const channelId = input.channelId || meta.defaultChannelId;

  if (!teamId || !channelId) {
    throw new Error(
      "No target Microsoft Teams channel selected. Choose a team and channel in Integrations first."
    );
  }

  const htmlParts: string[] = [];
  if (input.heading) {
    htmlParts.push(`<strong>${escapeHtml(input.heading)}</strong><br/>`);
  }
  htmlParts.push(escapeHtml(input.body).replace(/\r?\n/g, "<br/>"));
  htmlParts.push("<br/><br/><em>Sent via FlowDesk (human-approved)</em>");

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/teams/${encodeURIComponent(teamId)}/channels/${encodeURIComponent(channelId)}/messages`,
    {
      method: "POST",
      headers: graphHeaders(token),
      body: JSON.stringify({
        body: {
          contentType: "html",
          content: htmlParts.join(""),
        },
      }),
    }
  );

  if (!res.ok) await handleGraphError(res, "posting channel message");

  const created = (await res.json()) as { id: string; webUrl?: string };
  return {
    messageId: created.id,
    webUrl: created.webUrl || null,
  };
}

/**
 * Tier B (Conditional): Checks whether the connected Microsoft account/tenant supports
 * reading online meetings & transcripts via Graph API, degrading gracefully on 403/401.
 */
export async function checkTeamsTranscriptAccess(workspaceId: string): Promise<{
  eligible: boolean;
  meetingCount?: number;
  message: string;
}> {
  const { token } = await getValidAccessToken(workspaceId, "TEAMS");

  const res = await fetch(
    "https://graph.microsoft.com/v1.0/me/onlineMeetings?$top=5",
    { headers: graphHeaders(token), cache: "no-store" }
  );

  if (res.status === 403 || res.status === 401 || res.status === 404) {
    return {
      eligible: false,
      message:
        "Transcript retrieval is not permitted on this Microsoft account/tenant (requires eligible M365 license + OnlineMeetings.Read / OnlineMeetingTranscript.Read.All admin consent). Use Paste Transcript or Audio Upload in Meeting to Action.",
    };
  }

  if (!res.ok) {
    return {
      eligible: false,
      message: `Graph API returned ${res.status} when probing meeting access. Fallback to Paste Transcript or Audio Upload.`,
    };
  }

  const data = (await res.json()) as { value?: unknown[] };
  return {
    eligible: true,
    meetingCount: data.value?.length ?? 0,
    message: `Account can access online meetings (${data.value?.length ?? 0} recent item(s) found).`,
  };
}
