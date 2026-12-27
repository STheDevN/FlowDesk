import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGitHubMetadata } from "@/lib/integrations/github";
import { getJiraMetadata } from "@/lib/integrations/jira";
import { ApprovalsClient, type SerializedApprovalItem } from "./ApprovalsClient";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspace } = await getActiveWorkspace(user.id);

  const [items, githubIntegration, jiraIntegration] = await Promise.all([
    prisma.approvalItem.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.integration.findUnique({
      where: { workspaceId_provider: { workspaceId: workspace.id, provider: "GITHUB" } },
      select: { metadata: true },
    }),
    prisma.integration.findUnique({
      where: { workspaceId_provider: { workspaceId: workspace.id, provider: "JIRA" } },
      select: { metadata: true },
    }),
  ]);

  const ghMeta = getGitHubMetadata(githubIntegration?.metadata);
  const jiraMeta = getJiraMetadata(jiraIntegration?.metadata);

  const serialized: SerializedApprovalItem[] = items.map((item) => ({
    id: item.id,
    type: item.type,
    status: item.status,
    title: item.title,
    payload:
      item.payload && typeof item.payload === "object" && !Array.isArray(item.payload)
        ? (item.payload as Record<string, unknown>)
        : {},
    externalId: item.externalId,
    externalUrl: item.externalUrl,
    errorMessage: item.errorMessage,
    retryCount: item.retryCount,
    createdAt: item.createdAt.toISOString(),
    executedAt: item.executedAt ? item.executedAt.toISOString() : null,
  }));

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary" />
          Approval Queue
        </h1>
        <p className="text-gray-400 text-sm">
          Nothing is written to GitHub, Jira, Confluence, Slack, or Teams without explicit human
          approval. Edit drafts, approve individually, or batch-execute selected items.
        </p>
      </div>

      <ApprovalsClient
        items={serialized}
        githubRepos={ghMeta.selectedRepos || []}
        defaultGitHubRepo={ghMeta.defaultRepo}
        defaultJiraProjectKey={jiraMeta.defaultProjectKey}
      />
    </div>
  );
}
