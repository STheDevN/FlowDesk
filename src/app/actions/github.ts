"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { listGitHubRepos, syncGitHubActivity, getGitHubMetadata } from "@/lib/integrations/github";
import { logAudit } from "@/lib/audit";

export async function fetchGitHubReposAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return listGitHubRepos(workspace.id);
}

export async function saveGitHubReposAction(selectedRepos: string[], defaultRepo?: string) {
  const { user, workspace } = await requireWorkspace("ADMIN");

  const cleaned = Array.from(
    new Set(
      selectedRepos
        .map((r) => r.trim())
        .filter((r) => /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r))
    )
  ).slice(0, 10);

  const integration = await prisma.integration.findUnique({
    where: { workspaceId_provider: { workspaceId: workspace.id, provider: "GITHUB" } },
  });
  if (!integration) {
    throw new Error("GitHub is not connected.");
  }

  const resolvedDefault =
    defaultRepo && cleaned.includes(defaultRepo) ? defaultRepo : cleaned[0];

  const existingMeta = getGitHubMetadata(integration.metadata);

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      metadata: {
        ...existingMeta,
        selectedRepos: cleaned,
        ...(resolvedDefault ? { defaultRepo: resolvedDefault } : {}),
      },
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "GITHUB_REPOS_UPDATED",
    targetType: "INTEGRATION",
    targetId: integration.id,
    metadata: { selectedRepos: cleaned, defaultRepo: resolvedDefault || null },
  });

  revalidatePath("/dashboard/integrations");
  revalidatePath("/dashboard/approvals");
  return { selectedRepos: cleaned, defaultRepo: resolvedDefault };
}

export async function syncGitHubNowAction() {
  const { user, workspace } = await requireWorkspace("MEMBER");
  const result = await syncGitHubActivity(workspace.id);

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "GITHUB_SYNCED",
    targetType: "INTEGRATION",
    metadata: result,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/integrations");
  revalidatePath("/dashboard/reports");
  return result;
}
