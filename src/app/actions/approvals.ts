"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { createGitHubIssue } from "@/lib/integrations/github";
import { createJiraIssue } from "@/lib/integrations/jira";
import { publishConfluencePage } from "@/lib/integrations/confluence";
import { postSlackMessage } from "@/lib/integrations/slack";
import { sendTeamsChannelMessage } from "@/lib/integrations/teams";
import { logAudit } from "@/lib/audit";

export async function updateApprovalItemAction(
  approvalId: string,
  input: {
    title: string;
    description?: string;
    repo?: string;
    projectKey?: string;
    priority?: string;
    content?: string;
  }
) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const item = await prisma.approvalItem.findFirst({
    where: { id: approvalId, workspaceId: workspace.id },
  });
  if (!item) throw new Error("Approval item not found.");
  if (item.status !== "PENDING_REVIEW" && item.status !== "FAILED") {
    throw new Error("Only pending or failed items can be edited.");
  }

  const currentPayload =
    item.payload && typeof item.payload === "object" && !Array.isArray(item.payload)
      ? (item.payload as Record<string, unknown>)
      : {};

  const updatedPayload: Record<string, unknown> = {
    ...currentPayload,
    title: input.title.trim(),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.repo !== undefined && { repo: input.repo.trim() }),
    ...(input.projectKey !== undefined && { projectKey: input.projectKey.trim().toUpperCase() }),
    ...(input.priority !== undefined && { priority: input.priority }),
    ...(input.content !== undefined && { content: input.content }),
  };

  await prisma.approvalItem.update({
    where: { id: item.id },
    data: {
      title: input.title.trim(),
      payload: updatedPayload as Prisma.InputJsonValue,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "APPROVAL_EDITED",
    targetType: "APPROVAL_ITEM",
    targetId: item.id,
  });

  revalidatePath("/dashboard/approvals");
  return { success: true };
}

export async function rejectApprovalAction(approvalId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const item = await prisma.approvalItem.findFirst({
    where: { id: approvalId, workspaceId: workspace.id },
  });
  if (!item) throw new Error("Approval item not found.");
  if (item.status === "EXECUTED") {
    throw new Error("Executed items cannot be rejected.");
  }

  await prisma.approvalItem.update({
    where: { id: item.id },
    data: {
      status: "REJECTED",
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "APPROVAL_REJECTED",
    targetType: "APPROVAL_ITEM",
    targetId: item.id,
  });

  revalidatePath("/dashboard/approvals");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function approveAndExecuteAction(approvalId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const item = await prisma.approvalItem.findFirst({
    where: { id: approvalId, workspaceId: workspace.id },
  });
  if (!item) throw new Error("Approval item not found.");
  if (item.status === "EXECUTED") {
    return { success: true, alreadyExecuted: true, externalUrl: item.externalUrl };
  }
  if (item.status === "EXECUTING") {
    throw new Error("This action is already executing.");
  }

  // Optimistically lock the item to prevent double execution
  const locked = await prisma.approvalItem.updateMany({
    where: {
      id: item.id,
      workspaceId: workspace.id,
      status: { in: ["PENDING_REVIEW", "FAILED", "APPROVED"] },
    },
    data: {
      status: "EXECUTING",
      reviewedById: user.id,
      reviewedAt: new Date(),
      errorMessage: null,
    },
  });

  if (locked.count === 0) {
    throw new Error("Could not lock approval item for execution.");
  }

  const payload =
    item.payload && typeof item.payload === "object" && !Array.isArray(item.payload)
      ? (item.payload as Record<string, unknown>)
      : {};

  try {
    let externalId: string | null = null;
    let externalUrl: string | null = null;

    if (item.type === "GITHUB_ISSUE") {
      const title =
        (typeof payload.title === "string" && payload.title.trim()) || item.title;
      const bodyLines = [
        typeof payload.description === "string" ? payload.description.trim() : "",
        "",
        typeof payload.priority === "string" ? `**Priority:** ${payload.priority}` : "",
        "_Created via FlowDesk (human-approved)_",
      ].filter((l) => l !== "");

      const created = await createGitHubIssue(workspace.id, {
        repo: typeof payload.repo === "string" ? payload.repo : undefined,
        title,
        body: bodyLines.join("\n"),
      });

      externalId = created.externalId;
      externalUrl = created.url;

      if (typeof payload.ticketId === "string" && payload.ticketId) {
        await prisma.ticket.updateMany({
          where: { id: payload.ticketId, workspaceId: workspace.id },
          data: {
            issueKey: `#${created.issueNumber}`,
            externalId: created.externalId,
            url: created.url,
            platform: "GITHUB",
          },
        });
      }
    } else if (item.type === "SLACK_MESSAGE") {
      const content =
        (typeof payload.content === "string" && payload.content) || item.title;
      const result = await postSlackMessage(workspace.id, {
        heading: item.title,
        text: content,
        footer: "Approved & sent via FlowDesk",
      });
      externalId = result.ts || `slack-${Date.now()}`;
    } else if (item.type === "JIRA_TICKET") {
      const summary =
        (typeof payload.title === "string" && payload.title.trim()) || item.title;
      const description =
        typeof payload.description === "string" ? payload.description.trim() : "";
      const priority =
        typeof payload.priority === "string" ? payload.priority : undefined;
      const projectKey =
        typeof payload.projectKey === "string" && payload.projectKey.trim()
          ? payload.projectKey.trim().toUpperCase()
          : undefined;

      const created = await createJiraIssue(workspace.id, {
        projectKey,
        summary,
        description,
        priority,
      });

      externalId = created.issueKey;
      externalUrl = created.url;

      if (typeof payload.ticketId === "string" && payload.ticketId) {
        await prisma.ticket.updateMany({
          where: { id: payload.ticketId, workspaceId: workspace.id },
          data: {
            issueKey: created.issueKey,
            externalId: created.externalId,
            url: created.url,
            platform: "JIRA",
          },
        });
      }
    } else if (item.type === "CONFLUENCE_PAGE") {
      const title =
        (typeof payload.title === "string" && payload.title.trim()) || item.title;
      const markdownBody =
        (typeof payload.description === "string" && payload.description) ||
        (typeof payload.content === "string" && payload.content) ||
        "";
      const existingPageId =
        typeof payload.existingPageId === "string" ? payload.existingPageId : null;
      const spaceId =
        typeof payload.spaceId === "string" && payload.spaceId.trim()
          ? payload.spaceId.trim()
          : undefined;

      const published = await publishConfluencePage(workspace.id, {
        spaceId,
        title,
        markdownBody,
        existingPageId,
      });

      externalId = published.pageId;
      externalUrl = published.url;

      if (typeof payload.reportId === "string" && payload.reportId) {
        await prisma.report.updateMany({
          where: { id: payload.reportId, workspaceId: workspace.id },
          data: {
            confluencePageId: published.pageId,
            confluenceUrl: published.url,
          },
        });
      }
      if (typeof payload.meetingId === "string" && payload.meetingId) {
        await prisma.meeting.updateMany({
          where: { id: payload.meetingId, workspaceId: workspace.id },
          data: {
            confluencePageId: published.pageId,
            confluenceUrl: published.url,
          },
        });
      }
    } else if (item.type === "TEAMS_MESSAGE") {
      const content =
        (typeof payload.content === "string" && payload.content) ||
        (typeof payload.description === "string" && payload.description) ||
        item.title;
      const result = await sendTeamsChannelMessage(workspace.id, {
        teamId: typeof payload.teamId === "string" ? payload.teamId : undefined,
        channelId: typeof payload.channelId === "string" ? payload.channelId : undefined,
        heading: item.title,
        body: content,
      });
      externalId = result.messageId;
      externalUrl = result.webUrl;
    }

    await prisma.approvalItem.update({
      where: { id: item.id },
      data: {
        status: "EXECUTED",
        externalId,
        externalUrl,
        executedAt: new Date(),
        errorMessage: null,
      },
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "APPROVAL_EXECUTED",
      targetType: "APPROVAL_ITEM",
      targetId: item.id,
      metadata: { type: item.type, externalId, externalUrl },
    });

    revalidatePath("/dashboard/approvals");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/simulate");
    return { success: true, externalId, externalUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Execution failed.";
    await prisma.approvalItem.update({
      where: { id: item.id },
      data: {
        status: "FAILED",
        errorMessage: message,
        retryCount: { increment: 1 },
      },
    });

    await logAudit({
      workspaceId: workspace.id,
      userId: user.id,
      action: "APPROVAL_FAILED",
      targetType: "APPROVAL_ITEM",
      targetId: item.id,
      metadata: { type: item.type, error: message },
    });

    revalidatePath("/dashboard/approvals");
    throw new Error(message);
  }
}

export async function approveBatchAction(approvalIds: string[]) {
  const results: Array<{ id: string; success: boolean; error?: string }> = [];
  for (const id of approvalIds.slice(0, 10)) {
    try {
      await approveAndExecuteAction(id);
      results.push({ id, success: true });
    } catch (err) {
      results.push({
        id,
        success: false,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  }
  return results;
}
