import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyHmacSha256 } from "@/lib/crypto";
import { extractTicketKey, getGitHubMetadata } from "@/lib/integrations/github";

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "GITHUB_WEBHOOK_SECRET is not configured" },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  const event = request.headers.get("x-github-event");

  if (!verifyHmacSha256(rawBody, secret, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  if (event === "ping") {
    return NextResponse.json({ ok: true, event: "ping" });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const repoFullName =
    typeof (payload.repository as { full_name?: unknown } | undefined)?.full_name === "string"
      ? (payload.repository as { full_name: string }).full_name
      : null;

  if (!repoFullName) {
    return NextResponse.json({ ok: true, ignored: "no_repository" });
  }

  // Match all workspaces that explicitly track this repository
  const integrations = await prisma.integration.findMany({
    where: { provider: "GITHUB", status: "CONNECTED" },
    select: { id: true, workspaceId: true, metadata: true },
  });

  const matching = integrations.filter((i) => {
    const meta = getGitHubMetadata(i.metadata);
    return meta.selectedRepos?.includes(repoFullName);
  });

  if (matching.length === 0) {
    return NextResponse.json({ ok: true, ignored: "untracked_repository" });
  }

  let processed = 0;

  for (const integration of matching) {
    if (event === "pull_request") {
      const pr = payload.pull_request as
        | {
            number: number;
            title: string;
            state: string;
            merged_at: string | null;
            updated_at: string;
            html_url: string;
            user?: { login?: string };
            head?: { ref?: string };
          }
        | undefined;
      if (!pr) continue;

      const status = pr.merged_at ? "merged" : pr.state;
      const linkedTicketKey = extractTicketKey(pr.title) || extractTicketKey(pr.head?.ref);
      const occurredAt = new Date(pr.merged_at || pr.updated_at || Date.now());

      await prisma.externalActivity.upsert({
        where: {
          workspaceId_provider_type_externalId: {
            workspaceId: integration.workspaceId,
            provider: "GITHUB",
            type: "PR",
            externalId: `${repoFullName}#${pr.number}`,
          },
        },
        update: {
          title: `#${pr.number}: ${pr.title}`,
          url: pr.html_url,
          author: pr.user?.login || null,
          status,
          linkedTicketKey,
          occurredAt,
        },
        create: {
          workspaceId: integration.workspaceId,
          integrationId: integration.id,
          provider: "GITHUB",
          type: "PR",
          externalId: `${repoFullName}#${pr.number}`,
          repo: repoFullName,
          title: `#${pr.number}: ${pr.title}`,
          url: pr.html_url,
          author: pr.user?.login || null,
          status,
          linkedTicketKey,
          occurredAt,
        },
      });
      processed++;
    } else if (event === "issues") {
      const issue = payload.issue as
        | {
            number: number;
            title: string;
            state: string;
            updated_at: string;
            html_url: string;
            user?: { login?: string };
          }
        | undefined;
      if (!issue) continue;

      await prisma.externalActivity.upsert({
        where: {
          workspaceId_provider_type_externalId: {
            workspaceId: integration.workspaceId,
            provider: "GITHUB",
            type: "ISSUE",
            externalId: `${repoFullName}#${issue.number}`,
          },
        },
        update: {
          title: `#${issue.number}: ${issue.title}`,
          url: issue.html_url,
          author: issue.user?.login || null,
          status: issue.state,
          linkedTicketKey: extractTicketKey(issue.title),
          occurredAt: new Date(issue.updated_at || Date.now()),
        },
        create: {
          workspaceId: integration.workspaceId,
          integrationId: integration.id,
          provider: "GITHUB",
          type: "ISSUE",
          externalId: `${repoFullName}#${issue.number}`,
          repo: repoFullName,
          title: `#${issue.number}: ${issue.title}`,
          url: issue.html_url,
          author: issue.user?.login || null,
          status: issue.state,
          linkedTicketKey: extractTicketKey(issue.title),
          occurredAt: new Date(issue.updated_at || Date.now()),
        },
      });
      processed++;
    } else if (event === "push") {
      const commits = (payload.commits || []) as Array<{
        id: string;
        message: string;
        url: string;
        timestamp?: string;
        author?: { username?: string; name?: string };
      }>;

      for (const c of commits.slice(0, 20)) {
        const messageLine = c.message.split("\n")[0].slice(0, 200);
        await prisma.externalActivity.upsert({
          where: {
            workspaceId_provider_type_externalId: {
              workspaceId: integration.workspaceId,
              provider: "GITHUB",
              type: "COMMIT",
              externalId: c.id,
            },
          },
          update: {
            title: messageLine,
            url: c.url,
            author: c.author?.username || c.author?.name || null,
            linkedTicketKey: extractTicketKey(c.message),
            occurredAt: new Date(c.timestamp || Date.now()),
          },
          create: {
            workspaceId: integration.workspaceId,
            integrationId: integration.id,
            provider: "GITHUB",
            type: "COMMIT",
            externalId: c.id,
            repo: repoFullName,
            title: messageLine,
            url: c.url,
            author: c.author?.username || c.author?.name || null,
            status: "committed",
            linkedTicketKey: extractTicketKey(c.message),
            occurredAt: new Date(c.timestamp || Date.now()),
          },
        });
        processed++;
      }
    }
  }

  return NextResponse.json({ ok: true, event, processed });
}
