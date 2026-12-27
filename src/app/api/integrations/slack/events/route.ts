import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySlackSignature } from "@/lib/integrations/slack";

/**
 * Unified Slack Events API + Slash Commands endpoint.
 * Configure Slack App:
 *  - Request URL (Events API): https://<domain>/api/integrations/slack/events
 *  - Slash Command (/flowdesk): https://<domain>/api/integrations/slack/events
 */
export async function POST(request: Request) {
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  if (!signingSecret) {
    return NextResponse.json(
      { error: "SLACK_SIGNING_SECRET is not configured" },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const timestamp = request.headers.get("x-slack-request-timestamp");
  const signature = request.headers.get("x-slack-signature");

  if (!verifySlackSignature(rawBody, timestamp, signature, signingSecret)) {
    return NextResponse.json({ error: "Invalid Slack signature" }, { status: 401 });
  }

  const contentType = request.headers.get("content-type") || "";

  // 1. JSON Events API payload (url_verification & event_callback)
  if (contentType.includes("application/json")) {
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    if (payload.type === "url_verification" && typeof payload.challenge === "string") {
      return NextResponse.json({ challenge: payload.challenge });
    }

    return NextResponse.json({ ok: true });
  }

  // 2. Form-encoded Slash Command (e.g. /flowdesk status | approvals | standup | help)
  const form = new URLSearchParams(rawBody);
  const teamId = form.get("team_id") || "";
  const subcommand = (form.get("text") || "status").trim().toLowerCase().split(/\s+/)[0];

  const integration = teamId
    ? await prisma.integration.findFirst({
        where: { provider: "SLACK", workspaceExternalId: teamId },
        include: { workspace: { select: { id: true, name: true } } },
      })
    : null;

  if (!integration) {
    return NextResponse.json({
      response_type: "ephemeral",
      text: "This Slack workspace is not connected to FlowDesk yet. Connect it in *Dashboard → Integrations*.",
    });
  }

  const workspaceId = integration.workspace.id;

  if (subcommand === "help") {
    return NextResponse.json({
      response_type: "ephemeral",
      text:
        "*FlowDesk Slash Commands*\n" +
        "• `/flowdesk status` — Workspace meeting, ticket, and approval summary\n" +
        "• `/flowdesk approvals` — Count of actions awaiting human approval\n" +
        "• `/flowdesk standup` — Latest generated standup preview\n" +
        "• `/flowdesk help` — Show this message",
    });
  }

  if (subcommand === "approvals") {
    const pending = await prisma.approvalItem.findMany({
      where: { workspaceId, status: "PENDING_REVIEW" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { title: true, type: true },
    });

    if (pending.length === 0) {
      return NextResponse.json({
        response_type: "ephemeral",
        text: `No pending approvals in *${integration.workspace.name}*.`,
      });
    }

    const lines = pending.map((p) => `• *[${p.type}]* ${p.title}`).join("\n");
    return NextResponse.json({
      response_type: "ephemeral",
      text: `*Pending Approvals (${pending.length})* in *${integration.workspace.name}*:\n${lines}\n\nReview and approve inside FlowDesk → *Approvals*.`,
    });
  }

  if (subcommand === "standup") {
    const latest = await prisma.report.findFirst({
      where: { workspaceId, type: "STANDUP" },
      orderBy: { createdAt: "desc" },
      select: { content: true, createdAt: true },
    });

    if (!latest) {
      return NextResponse.json({
        response_type: "ephemeral",
        text: "No standups generated yet. Open FlowDesk → *Standup Generator* to create one.",
      });
    }

    let preview = "Standup output saved in FlowDesk.";
    try {
      const parsed = JSON.parse(latest.content) as { formats?: { slackStandup?: string } };
      if (parsed.formats?.slackStandup) preview = parsed.formats.slackStandup;
    } catch {
      // Leave fallback preview
    }

    return NextResponse.json({
      response_type: "ephemeral",
      text: `*Latest Standup (${latest.createdAt.toLocaleDateString()}):*\n${preview}`,
    });
  }

  // Default: status overview
  const [meetings, openTickets, pendingApprovals, githubPrs] = await Promise.all([
    prisma.meeting.count({ where: { workspaceId } }),
    prisma.ticket.count({ where: { workspaceId, status: { not: "DONE" } } }),
    prisma.approvalItem.count({ where: { workspaceId, status: "PENDING_REVIEW" } }),
    prisma.externalActivity.count({
      where: { workspaceId, provider: "GITHUB", type: "PR" },
    }),
  ]);

  return NextResponse.json({
    response_type: "ephemeral",
    text:
      `*FlowDesk Status — ${integration.workspace.name}*\n` +
      `• Meetings tracked: *${meetings}*\n` +
      `• Open tickets: *${openTickets}*\n` +
      `• Pending approvals: *${pendingApprovals}*\n` +
      `• Synced GitHub PRs: *${githubPrs}*`,
  });
}
