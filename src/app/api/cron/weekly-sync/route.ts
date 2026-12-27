import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { safeEqual } from "@/lib/crypto";
import { syncGitHubActivity, getGitHubMetadata } from "@/lib/integrations/github";
import { syncJiraIssues, getJiraMetadata } from "@/lib/integrations/jira";

export const dynamic = "force-dynamic";

/**
 * Provider-agnostic scheduled sync endpoint (compatible with Cloudflare Cron Triggers
 * or GitHub Actions cron). Authenticate using `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const expected = `Bearer ${cronSecret}`;
  if (!safeEqual(authHeader, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const integrations = await prisma.integration.findMany({
    where: {
      provider: { in: ["GITHUB", "JIRA"] },
      status: "CONNECTED",
    },
    select: {
      workspaceId: true,
      provider: true,
      metadata: true,
    },
    take: 25,
  });

  const results: Array<{
    workspaceId: string;
    provider: string;
    ok: boolean;
    summary?: string;
    error?: string;
  }> = [];

  for (const integration of integrations) {
    try {
      if (integration.provider === "GITHUB") {
        const meta = getGitHubMetadata(integration.metadata);
        if (!meta.selectedRepos?.length) continue;
        const res = await syncGitHubActivity(integration.workspaceId);
        results.push({
          workspaceId: integration.workspaceId,
          provider: "GITHUB",
          ok: true,
          summary: `${res.commitsSynced}c/${res.prsSynced}pr/${res.issuesSynced}i`,
        });
      } else if (integration.provider === "JIRA") {
        const meta = getJiraMetadata(integration.metadata);
        if (!meta.defaultProjectKey) continue;
        const res = await syncJiraIssues(integration.workspaceId);
        results.push({
          workspaceId: integration.workspaceId,
          provider: "JIRA",
          ok: true,
          summary: `${res.fetched} fetched, ${res.localTicketsUpdated} updated`,
        });
      }
    } catch (err) {
      results.push({
        workspaceId: integration.workspaceId,
        provider: integration.provider,
        ok: false,
        error: err instanceof Error ? err.message : "Sync failed",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    processed: results.length,
    results,
  });
}
