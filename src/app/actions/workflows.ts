"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

interface MeetingSummaryJson {
  title?: string;
  project?: string;
  participants?: string[];
  executiveSummary?: string;
  actionItems?: Array<{
    task: string;
    assignee: string;
    deadline: string;
    dependencyOrNote?: string;
  }>;
  keyDecisions?: Array<{ category: string; decision: string }>;
  issuesAndRisks?: Array<{ category: string; risk: string }>;
  backlog?: string[];
  nextMeeting?: { title?: string; focus?: string };
}

function formatMeetingMarkdown(meetingTitle: string, parsed: MeetingSummaryJson): string {
  const lines: string[] = [];
  lines.push(`# ${parsed.title || meetingTitle}`);
  if (parsed.project) lines.push(`Project: ${parsed.project}`);
  if (parsed.participants?.length) lines.push(`Participants: ${parsed.participants.join(", ")}`);
  lines.push("");

  if (parsed.executiveSummary) {
    lines.push("## Executive Summary");
    lines.push(parsed.executiveSummary);
    lines.push("");
  }

  if (parsed.keyDecisions?.length) {
    lines.push("## Key Decisions");
    for (const d of parsed.keyDecisions) {
      lines.push(`- ${d.category}: ${d.decision}`);
    }
    lines.push("");
  }

  if (parsed.actionItems?.length) {
    lines.push("## Action Items");
    for (const a of parsed.actionItems) {
      lines.push(
        `- ${a.task} (Owner: ${a.assignee}, Due: ${a.deadline || "TBD"}${
          a.dependencyOrNote ? `, Note: ${a.dependencyOrNote}` : ""
        })`
      );
    }
    lines.push("");
  }

  if (parsed.issuesAndRisks?.length) {
    lines.push("## Issues & Risks");
    for (const r of parsed.issuesAndRisks) {
      lines.push(`- ${r.category}: ${r.risk}`);
    }
    lines.push("");
  }

  if (parsed.backlog?.length) {
    lines.push("## Backlog / Deferred");
    for (const b of parsed.backlog) lines.push(`- ${b}`);
    lines.push("");
  }

  return lines.join("\n");
}

function formatShortUpdate(meetingTitle: string, parsed: MeetingSummaryJson): string {
  const parts: string[] = [`*${parsed.title || meetingTitle}*`];
  if (parsed.executiveSummary) parts.push(parsed.executiveSummary);
  if (parsed.actionItems?.length) {
    parts.push("");
    parts.push("*Top Action Items:*");
    for (const a of parsed.actionItems.slice(0, 5)) {
      parts.push(`• ${a.task} — _${a.assignee}_ (${a.deadline || "TBD"})`);
    }
  }
  return parts.join("\n");
}

/**
 * Flagship FlowDesk 2.0 workflow:
 * Takes a processed meeting and queues draft actions across all connected integrations
 * inside the Human-in-the-Loop Approval Queue (zero unapproved external writes).
 */
export async function queueMeetingWorkflowAction(meetingId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, workspaceId: workspace.id },
    include: { tickets: true },
  });
  if (!meeting) throw new Error("Meeting not found in your workspace.");

  const integrations = await prisma.integration.findMany({
    where: { workspaceId: workspace.id, status: "CONNECTED" },
    select: { provider: true },
  });
  const connected = new Set(integrations.map((i) => i.provider));

  if (connected.size === 0) {
    throw new Error("Connect at least one integration (GitHub, Jira, Slack, Confluence, or Teams) first.");
  }

  let parsed: MeetingSummaryJson = {};
  if (meeting.summary && meeting.summary.startsWith("{")) {
    try {
      parsed = JSON.parse(meeting.summary) as MeetingSummaryJson;
    } catch {
      parsed = { executiveSummary: meeting.summary };
    }
  } else if (meeting.summary) {
    parsed = { executiveSummary: meeting.summary };
  }

  const createdItems: Array<{ type: string; title: string }> = [];

  // 1. Tickets -> Jira (if connected) or GitHub (if connected)
  if (connected.has("JIRA")) {
    for (const ticket of meeting.tickets) {
      await prisma.approvalItem.create({
        data: {
          workspaceId: workspace.id,
          meetingId: meeting.id,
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
      createdItems.push({ type: "JIRA_TICKET", title: ticket.title });
    }
  } else if (connected.has("GITHUB")) {
    for (const ticket of meeting.tickets) {
      await prisma.approvalItem.create({
        data: {
          workspaceId: workspace.id,
          meetingId: meeting.id,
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
      createdItems.push({ type: "GITHUB_ISSUE", title: ticket.title });
    }
  }

  // 2. Meeting Minutes -> Confluence
  if (connected.has("CONFLUENCE")) {
    const markdown = formatMeetingMarkdown(meeting.title, parsed);
    await prisma.approvalItem.create({
      data: {
        workspaceId: workspace.id,
        meetingId: meeting.id,
        type: "CONFLUENCE_PAGE",
        status: "PENDING_REVIEW",
        title: `Publish Minutes: ${meeting.title}`,
        payload: {
          meetingId: meeting.id,
          title: meeting.title,
          description: markdown,
          existingPageId: meeting.confluencePageId || undefined,
        },
        reviewedById: user.id,
      },
    });
    createdItems.push({ type: "CONFLUENCE_PAGE", title: meeting.title });
  }

  // 3. Summary Update -> Slack
  if (connected.has("SLACK")) {
    await prisma.approvalItem.create({
      data: {
        workspaceId: workspace.id,
        meetingId: meeting.id,
        type: "SLACK_MESSAGE",
        status: "PENDING_REVIEW",
        title: `Slack Summary: ${meeting.title}`,
        payload: {
          meetingId: meeting.id,
          content: formatShortUpdate(meeting.title, parsed),
        },
        reviewedById: user.id,
      },
    });
    createdItems.push({ type: "SLACK_MESSAGE", title: meeting.title });
  }

  // 4. Summary Update -> Microsoft Teams
  if (connected.has("TEAMS")) {
    await prisma.approvalItem.create({
      data: {
        workspaceId: workspace.id,
        meetingId: meeting.id,
        type: "TEAMS_MESSAGE",
        status: "PENDING_REVIEW",
        title: `Teams Summary: ${meeting.title}`,
        payload: {
          meetingId: meeting.id,
          content: formatShortUpdate(meeting.title, parsed).replace(/\*/g, ""),
        },
        reviewedById: user.id,
      },
    });
    createdItems.push({ type: "TEAMS_MESSAGE", title: meeting.title });
  }

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "WORKFLOW_QUEUED",
    targetType: "MEETING",
    targetId: meeting.id,
    metadata: { queuedCount: createdItems.length, types: createdItems.map((i) => i.type) },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/approvals");
  return { queuedCount: createdItems.length, items: createdItems };
}

export async function createWorkflowRuleAction(input: {
  name: string;
  trigger: string;
  actions: string[];
}) {
  const { user, workspace } = await requireWorkspace("ADMIN");
  if (!input.name.trim()) throw new Error("Rule name is required.");
  if (input.actions.length === 0) throw new Error("Select at least one target action.");

  const rule = await prisma.workflowRule.create({
    data: {
      workspaceId: workspace.id,
      name: input.name.trim().slice(0, 100),
      trigger: input.trigger.trim(),
      actions: input.actions as Prisma.InputJsonValue,
      enabled: true,
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "WORKFLOW_RULE_CREATED",
    targetType: "WORKFLOW_RULE",
    targetId: rule.id,
    metadata: { name: rule.name, trigger: rule.trigger },
  });

  revalidatePath("/dashboard/workflows");
  return rule;
}

export async function toggleWorkflowRuleAction(ruleId: string, enabled: boolean) {
  const { workspace } = await requireWorkspace("ADMIN");
  const rule = await prisma.workflowRule.findFirst({
    where: { id: ruleId, workspaceId: workspace.id },
  });
  if (!rule) throw new Error("Workflow rule not found.");

  await prisma.workflowRule.update({
    where: { id: rule.id },
    data: { enabled },
  });

  revalidatePath("/dashboard/workflows");
  return { success: true };
}

export async function deleteWorkflowRuleAction(ruleId: string) {
  const { workspace } = await requireWorkspace("ADMIN");
  const rule = await prisma.workflowRule.findFirst({
    where: { id: ruleId, workspaceId: workspace.id },
  });
  if (!rule) throw new Error("Workflow rule not found.");

  await prisma.workflowRule.delete({ where: { id: rule.id } });
  revalidatePath("/dashboard/workflows");
  return { success: true };
}
