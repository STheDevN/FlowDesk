"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import {
  getConfluenceMetadata,
  listConfluenceSpaces,
} from "@/lib/integrations/confluence";
import { getValidAccessToken } from "@/lib/integrations/vault";
import { logAudit } from "@/lib/audit";

export async function fetchConfluenceSpacesAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return listConfluenceSpaces(workspace.id);
}

export async function saveConfluenceSpaceAction(input: {
  spaceId: string;
  spaceKey: string;
  spaceName: string;
}) {
  const { user, workspace } = await requireWorkspace("ADMIN");

  const integration = await prisma.integration.findUnique({
    where: { workspaceId_provider: { workspaceId: workspace.id, provider: "CONFLUENCE" } },
  });
  if (!integration) throw new Error("Confluence is not connected.");

  const existing = getConfluenceMetadata(integration.metadata);

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      metadata: {
        ...existing,
        defaultSpaceId: input.spaceId.trim(),
        defaultSpaceKey: input.spaceKey.trim(),
        defaultSpaceName: input.spaceName.trim(),
      },
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "CONFLUENCE_SPACE_UPDATED",
    targetType: "INTEGRATION",
    targetId: integration.id,
    metadata: input,
  });

  revalidatePath("/dashboard/integrations");
  revalidatePath("/dashboard/approvals");
  return input;
}

export async function queueReportForConfluenceAction(reportId: string) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId: workspace.id },
  });
  if (!report) throw new Error("Report not found.");

  await getValidAccessToken(workspace.id, "CONFLUENCE");

  const title = report.title || `FlowDesk Report (${new Date().toLocaleDateString()})`;
  const approval = await prisma.approvalItem.create({
    data: {
      workspaceId: workspace.id,
      reportId: report.id,
      type: "CONFLUENCE_PAGE",
      status: "PENDING_REVIEW",
      title: `Publish to Confluence: ${title}`,
      payload: {
        reportId: report.id,
        title,
        description: report.content,
        existingPageId: report.confluencePageId || undefined,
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
    metadata: { type: "CONFLUENCE_PAGE", reportId: report.id },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/approvals");
  return { success: true, approvalId: approval.id, status: "PENDING_REVIEW" as const };
}
