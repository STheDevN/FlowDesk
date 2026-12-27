import crypto from "crypto";
import { safeEqual } from "@/lib/crypto";
import { getValidAccessToken } from "@/lib/integrations/vault";

export interface SlackChannelSummary {
  id: string;
  name: string;
  isPrivate: boolean;
  isMember: boolean;
}

export interface SlackMetadata {
  teamId?: string;
  teamName?: string;
  defaultChannelId?: string;
  defaultChannelName?: string;
}

export function getSlackMetadata(raw: unknown): SlackMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  return {
    teamId: typeof obj.teamId === "string" ? obj.teamId : undefined,
    teamName: typeof obj.teamName === "string" ? obj.teamName : undefined,
    defaultChannelId:
      typeof obj.defaultChannelId === "string" ? obj.defaultChannelId : undefined,
    defaultChannelName:
      typeof obj.defaultChannelName === "string" ? obj.defaultChannelName : undefined,
  };
}

/**
 * Verifies Slack request authenticity (`X-Slack-Signature` + 5-minute replay window).
 */
export function verifySlackSignature(
  rawBody: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  signingSecret: string
): boolean {
  if (!timestampHeader || !signatureHeader) return false;
  const ts = Number.parseInt(timestampHeader, 10);
  if (!Number.isFinite(ts)) return false;

  // Reject requests older than 5 minutes to prevent replay attacks
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > 60 * 5) return false;

  const baseString = `v0:${timestampHeader}:${rawBody}`;
  const expected =
    "v0=" + crypto.createHmac("sha256", signingSecret).update(baseString, "utf8").digest("hex");

  return safeEqual(expected, signatureHeader);
}

/**
 * Builds clean Block Kit blocks for FlowDesk standups, summaries, and alerts.
 */
export function buildSlackBlocks(input: {
  heading?: string;
  body: string;
  footer?: string;
}) {
  const blocks: Array<Record<string, unknown>> = [];

  if (input.heading) {
    blocks.push({
      type: "header",
      text: {
        type: "plain_text",
        text: input.heading.slice(0, 150),
        emoji: true,
      },
    });
  }

  // Slack section text limit is 3000 chars
  blocks.push({
    type: "section",
    text: {
      type: "mrkdwn",
      text: input.body.slice(0, 2900),
    },
  });

  if (input.footer) {
    blocks.push({
      type: "context",
      elements: [{ type: "mrkdwn", text: input.footer.slice(0, 500) }],
    });
  }

  return blocks;
}

/**
 * Lists public Slack channels the workspace bot can read/post to.
 */
export async function listSlackChannels(workspaceId: string): Promise<SlackChannelSummary[]> {
  const { token } = await getValidAccessToken(workspaceId, "SLACK");

  const res = await fetch(
    "https://slack.com/api/conversations.list?types=public_channel&exclude_archived=true&limit=100",
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`Slack channel listing failed (${res.status}).`);
  }

  const data = (await res.json()) as {
    ok: boolean;
    error?: string;
    channels?: Array<{
      id: string;
      name: string;
      is_private?: boolean;
      is_member?: boolean;
    }>;
  };

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error || "could_not_list_channels"}`);
  }

  return (data.channels || []).map((ch) => ({
    id: ch.id,
    name: ch.name,
    isPrivate: Boolean(ch.is_private),
    isMember: Boolean(ch.is_member),
  }));
}

/**
 * Posts a Block Kit message via Slack Bot API (`chat.postMessage`) if a channel ID is configured,
 * otherwise falls back to the stored encrypted incoming webhook URL.
 */
export async function postSlackMessage(
  workspaceId: string,
  input: {
    channelId?: string;
    text: string;
    heading?: string;
    footer?: string;
  }
): Promise<{ deliveredVia: "bot" | "webhook"; channel?: string; ts?: string }> {
  const { token, integration } = await getValidAccessToken(workspaceId, "SLACK");
  if (!integration) {
    throw new Error("Slack is not connected. Please connect Slack in Integrations.");
  }

  const meta = getSlackMetadata(integration.metadata);
  const channelId = input.channelId || meta.defaultChannelId;
  const blocks = buildSlackBlocks({
    heading: input.heading,
    body: input.text,
    footer: input.footer || "Sent via FlowDesk",
  });

  if (channelId && token) {
    const res = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: channelId,
        text: input.text.slice(0, 2900),
        blocks,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        channel?: string;
        ts?: string;
      };
      if (data.ok) {
        return { deliveredVia: "bot", channel: data.channel, ts: data.ts };
      }
      // Fall back to webhook only if bot isn't in channel / missing chat:write scope
      if (!integration.webhookUrl) {
        throw new Error(
          `Slack post failed: ${data.error || "unknown_error"} (invite the bot to the channel if needed).`
        );
      }
    }
  }

  if (integration.webhookUrl) {
    const res = await fetch(integration.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: input.text.slice(0, 2900),
        blocks,
      }),
    });

    if (!res.ok) {
      throw new Error(`Slack webhook failed with status ${res.status}.`);
    }

    return { deliveredVia: "webhook" };
  }

  throw new Error(
    "Slack is connected, but no default channel or incoming webhook is configured. Select a channel in Integrations."
  );
}
