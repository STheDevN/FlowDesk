"use server";

import type { IntegrationProvider } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { getValidAccessToken } from "@/lib/integrations/vault";
import { logAudit } from "@/lib/audit";

const VALID_PROVIDERS: IntegrationProvider[] = [
  "GITHUB",
  "JIRA",
  "CONFLUENCE",
  "SLACK",
  "TEAMS",
];

/**
 * Safely disconnects an integration from the caller's active workspace.
 * Enforces ADMIN/OWNER role and never accepts a caller-supplied userId.
 */
export async function disconnectIntegration(provider: IntegrationProvider) {
  if (!VALID_PROVIDERS.includes(provider)) {
    throw new Error("Invalid integration provider.");
  }

  const { user, workspace } = await requireWorkspace("ADMIN");

  await prisma.integration.deleteMany({
    where: {
      workspaceId: workspace.id,
      provider,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "INTEGRATION_DISCONNECTED",
    targetType: "INTEGRATION",
    metadata: { provider },
  });

  revalidatePath("/dashboard/integrations");
  return { success: true };
}

/**
 * Enforces explicit human-approved queueing before external writes execute (Phases 3–7).
 * Replaces the legacy mocked export actions.
 */
export async function exportTicketToJira(ticketId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");
  if (!ticketId || ticketId === "mock_ticket_id") {
    throw new Error("Invalid ticket ID. Refresh the page and try a saved ticket.");
  }

  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId: workspace.id },
  });
  if (!ticket) {
    throw new Error("Ticket not found in your workspace.");
  }

  // Ensure Jira is actually connected & token is valid before queueing
  await getValidAccessToken(workspace.id, "JIRA");

  const approval = await prisma.approvalItem.create({
    data: {
      workspaceId: workspace.id,
      meetingId: ticket.meetingId,
      type: "JIRA_TICKET",
      status: "PENDING_REVIEW",
      title: `Create Jira Ticket: ${ticket.title}`,
      payload: {
        ticketId: ticket.id,
        title: ticket.title,
        description: ticket.description || "",
        priority: ticket.priority,
      },
      reviewedById: user.id,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "APPROVAL_QUEUED",
    targetType: "APPROVAL_ITEM",
    targetId: approval.id,
    metadata: { type: "JIRA_TICKET", ticketId: ticket.id },
  });

  revalidatePath("/dashboard");
  return { success: true, approvalId: approval.id, status: "PENDING_REVIEW" as const };
}

export async function sendStandupToSlack(reportId: string, formatKey: string, content: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId: workspace.id },
  });
  if (!report) throw new Error("Report not found in your workspace.");

  const { integration } = await getValidAccessToken(workspace.id, "SLACK");
  if (!integration) {
    throw new Error("Slack is not connected. Please connect Slack in Integrations.");
  }

  // If an incoming webhook is configured, post directly; otherwise queue for Phase 5 bot channel selection
  if (integration.webhookUrl) {
    const res = await fetch(integration.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: content,
        blocks: [
          {
            type: "section",
            text: { type: "mrkdwn", text: content },
          },
          {
            type: "context",
            elements: [
              { type: "mrkdwn", text: `Sent via FlowDesk (${formatKey})` },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Slack webhook failed with status ${res.status}.`);
    }

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "SLACK_MESSAGE_SENT",
      targetType: "REPORT",
      targetId: report.id,
      metadata: { formatKey },
    });

    return { success: true, delivered: true };
  }

  throw new Error("Slack is connected, but no incoming webhook/channel is configured yet.");
}

export async function exportIssueToGitHub(ticketId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, workspaceId: workspace.id },
  });
  if (!ticket) throw new Error("Ticket not found in your workspace.");

  await getValidAccessToken(workspace.id, "GITHUB");

  const approval = await prisma.approvalItem.create({
    data: {
      workspaceId: workspace.id,
      meetingId: ticket.meetingId,
      type: "GITHUB_ISSUE",
      status: "PENDING_REVIEW",
      title: `Create GitHub Issue: ${ticket.title}`,
      payload: {
        ticketId: ticket.id,
        title: ticket.title,
        description: ticket.description || "",
        priority: ticket.priority,
      },
      reviewedById: user.id,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "APPROVAL_QUEUED",
    targetType: "APPROVAL_ITEM",
    targetId: approval.id,
    metadata: { type: "GITHUB_ISSUE", ticketId: ticket.id },
  });

  return { success: true, approvalId: approval.id, status: "PENDING_REVIEW" as const };
}

export async function sendStandupToTeams(reportId: string, formatKey: string, content: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId: workspace.id },
  });
  if (!report) throw new Error("Report not found in your workspace.");

  await getValidAccessToken(workspace.id, "TEAMS");

  const approval = await prisma.approvalItem.create({
    data: {
      workspaceId: workspace.id,
      reportId: report.id,
      type: "TEAMS_MESSAGE",
      status: "PENDING_REVIEW",
      title: `Post ${formatKey} to Microsoft Teams`,
      payload: { reportId: report.id, formatKey, content },
      reviewedById: user.id,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "APPROVAL_QUEUED",
    targetType: "APPROVAL_ITEM",
    targetId: approval.id,
    metadata: { type: "TEAMS_MESSAGE", reportId: report.id },
  });

  return { success: true, approvalId: approval.id, status: "PENDING_REVIEW" as const };
}
