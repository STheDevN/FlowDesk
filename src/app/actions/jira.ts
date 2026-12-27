"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import {
  addJiraComment,
  getJiraMetadata,
  listJiraProjects,
  syncJiraIssues,
} from "@/lib/integrations/jira";
import { logAudit } from "@/lib/audit";

export async function fetchJiraProjectsAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return listJiraProjects(workspace.id);
}

export async function saveJiraDefaultsAction(input: {
  projectKey: string;
  projectName?: string;
  issueType?: string;
}) {
  const { user, workspace } = await requireWorkspace("ADMIN");

  const projectKey = input.projectKey.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(projectKey)) {
    throw new Error("Invalid Jira project key.");
  }

  const integration = await prisma.integration.findUnique({
    where: { workspaceId_provider: { workspaceId: workspace.id, provider: "JIRA" } },
  });
  if (!integration) {
    throw new Error("Jira is not connected.");
  }

  const existing = getJiraMetadata(integration.metadata);
  const issueType = input.issueType?.trim() || existing.defaultIssueType || "Task";

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      metadata: {
        ...existing,
        defaultProjectKey: projectKey,
        defaultProjectName: input.projectName || existing.defaultProjectName,
        defaultIssueType: issueType,
      },
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "JIRA_DEFAULTS_UPDATED",
    targetType: "INTEGRATION",
    targetId: integration.id,
    metadata: { projectKey, issueType },
  });

  revalidatePath("/dashboard/integrations");
  revalidatePath("/dashboard/approvals");
  return { projectKey, issueType };
}

export async function syncJiraNowAction() {
  const { user, workspace } = await requireWorkspace("MEMBER");
  const result = await syncJiraIssues(workspace.id);

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "JIRA_SYNCED",
    targetType: "INTEGRATION",
    metadata: result,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/integrations");
  return result;
}

export async function postCommentToJiraAction(issueKey: string, commentText: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");
  if (!commentText.trim()) throw new Error("Comment cannot be empty.");

  const result = await addJiraComment(workspace.id, issueKey, commentText);

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "JIRA_COMMENT_POSTED",
    targetType: "TICKET",
    metadata: { issueKey: issueKey.trim().toUpperCase(), commentId: result.commentId },
  });

  return result;
}
