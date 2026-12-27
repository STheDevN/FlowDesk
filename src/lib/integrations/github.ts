import { prisma } from "@/lib/prisma";
import { getValidAccessToken } from "@/lib/integrations/vault";

export interface GitHubRepoSummary {
  id: number;
  fullName: string; // e.g., "owner/repo"
  name: string;
  private: boolean;
  htmlUrl: string;
  defaultBranch: string;
  updatedAt: string;
}

export interface GitHubMetadata {
  selectedRepos?: string[]; // ["owner/repo"]
  defaultRepo?: string;
}

const ISSUE_KEY_REGEX = /\b([A-Z][A-Z0-9]{1,9}-\d+)\b/;

export function extractTicketKey(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(ISSUE_KEY_REGEX);
  return match ? match[1] : null;
}

export function getGitHubMetadata(raw: unknown): GitHubMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  return {
    selectedRepos: Array.isArray(obj.selectedRepos)
      ? obj.selectedRepos.filter((r): r is string => typeof r === "string")
      : [],
    defaultRepo: typeof obj.defaultRepo === "string" ? obj.defaultRepo : undefined,
  };
}

function githubHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "FlowDesk-2.0",
  };
}

function assertValidRepoFullName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)) {
    throw new Error(`Invalid repository name: "${fullName}". Expected "owner/repo".`);
  }
  return trimmed;
}

async function handleGitHubResponseError(res: Response, action: string): Promise<never> {
  const remaining = res.headers.get("x-ratelimit-remaining");
  if (res.status === 403 && remaining === "0") {
    throw new Error("GitHub API rate limit reached. Please retry after the reset window.");
  }
  if (res.status === 401) {
    throw new Error("GitHub token is invalid or revoked. Please reconnect GitHub.");
  }
  const body = await res.text().catch(() => "");
  throw new Error(`GitHub ${action} failed (${res.status}): ${body.slice(0, 200)}`);
}

/**
 * Lists repositories accessible to the connected GitHub account (up to 50 most recently updated).
 */
export async function listGitHubRepos(workspaceId: string): Promise<GitHubRepoSummary[]> {
  const { token } = await getValidAccessToken(workspaceId, "GITHUB");

  const res = await fetch(
    "https://api.github.com/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator,organization_member",
    { headers: githubHeaders(token), cache: "no-store" }
  );

  if (!res.ok) {
    await handleGitHubResponseError(res, "repository listing");
  }

  const repos = (await res.json()) as Array<{
    id: number;
    full_name: string;
    name: string;
    private: boolean;
    html_url: string;
    default_branch: string;
    updated_at: string;
  }>;

  return repos.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    name: r.name,
    private: r.private,
    htmlUrl: r.html_url,
    defaultBranch: r.default_branch,
    updatedAt: r.updated_at,
  }));
}

/**
 * Syncs recent commits, pull requests, and issues from selected repositories into ExternalActivity.
 */
export async function syncGitHubActivity(
  workspaceId: string,
  options?: { repos?: string[]; daysBack?: number }
): Promise<{
  reposSynced: number;
  commitsSynced: number;
  prsSynced: number;
  issuesSynced: number;
}> {
  const { token, integration } = await getValidAccessToken(workspaceId, "GITHUB");
  if (!integration) {
    throw new Error("GitHub is not connected.");
  }

  const meta = getGitHubMetadata(integration.metadata);
  const repos = (options?.repos?.length ? options.repos : meta.selectedRepos || []).map(
    assertValidRepoFullName
  );

  if (repos.length === 0) {
    throw new Error("Select at least one GitHub repository before syncing.");
  }

  const daysBack = options?.daysBack ?? 14;
  const sinceIso = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  let commitsSynced = 0;
  let prsSynced = 0;
  let issuesSynced = 0;

  // Cap per-sync repo count to respect GitHub free-tier rate limits and serverless timeouts
  for (const repo of repos.slice(0, 5)) {
    // 1. Recent commits
    const commitsRes = await fetch(
      `https://api.github.com/repos/${repo}/commits?since=${encodeURIComponent(sinceIso)}&per_page=20`,
      { headers: githubHeaders(token), cache: "no-store" }
    );
    if (!commitsRes.ok && commitsRes.status !== 409) {
      // 409 = empty repository
      await handleGitHubResponseError(commitsRes, `commit sync (${repo})`);
    }
    if (commitsRes.ok) {
      const commits = (await commitsRes.json()) as Array<{
        sha: string;
        html_url: string;
        commit: { message: string; author?: { name?: string; date?: string } };
        author?: { login?: string };
      }>;

      for (const c of commits) {
        const messageLine = c.commit.message.split("\n")[0].slice(0, 200);
        const occurredAt = c.commit.author?.date ? new Date(c.commit.author.date) : new Date();
        await prisma.externalActivity.upsert({
          where: {
            workspaceId_provider_type_externalId: {
              workspaceId,
              provider: "GITHUB",
              type: "COMMIT",
              externalId: c.sha,
            },
          },
          update: {
            title: messageLine,
            url: c.html_url,
            author: c.author?.login || c.commit.author?.name || null,
            linkedTicketKey: extractTicketKey(c.commit.message),
            occurredAt,
          },
          create: {
            workspaceId,
            integrationId: integration.id,
            provider: "GITHUB",
            type: "COMMIT",
            externalId: c.sha,
            repo,
            title: messageLine,
            url: c.html_url,
            author: c.author?.login || c.commit.author?.name || null,
            status: "committed",
            linkedTicketKey: extractTicketKey(c.commit.message),
            occurredAt,
          },
        });
        commitsSynced++;
      }
    }

    // 2. Recent pull requests (all states)
    const prsRes = await fetch(
      `https://api.github.com/repos/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=20`,
      { headers: githubHeaders(token), cache: "no-store" }
    );
    if (!prsRes.ok) {
      await handleGitHubResponseError(prsRes, `PR sync (${repo})`);
    }
    const prs = (await prsRes.json()) as Array<{
      number: number;
      title: string;
      state: string;
      merged_at: string | null;
      updated_at: string;
      html_url: string;
      user?: { login?: string };
      head?: { ref?: string };
    }>;

    for (const pr of prs) {
      const occurredAt = new Date(pr.merged_at || pr.updated_at);
      const status = pr.merged_at ? "merged" : pr.state;
      const linkedTicketKey = extractTicketKey(pr.title) || extractTicketKey(pr.head?.ref);

      await prisma.externalActivity.upsert({
        where: {
          workspaceId_provider_type_externalId: {
            workspaceId,
            provider: "GITHUB",
            type: "PR",
            externalId: `${repo}#${pr.number}`,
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
          workspaceId,
          integrationId: integration.id,
          provider: "GITHUB",
          type: "PR",
          externalId: `${repo}#${pr.number}`,
          repo,
          title: `#${pr.number}: ${pr.title}`,
          url: pr.html_url,
          author: pr.user?.login || null,
          status,
          linkedTicketKey,
          occurredAt,
        },
      });
      prsSynced++;
    }

    // 3. Recent issues (excluding PRs returned by /issues endpoint)
    const issuesRes = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=all&since=${encodeURIComponent(sinceIso)}&per_page=20`,
      { headers: githubHeaders(token), cache: "no-store" }
    );
    if (!issuesRes.ok) {
      await handleGitHubResponseError(issuesRes, `issue sync (${repo})`);
    }
    const issues = (await issuesRes.json()) as Array<{
      number: number;
      title: string;
      state: string;
      updated_at: string;
      html_url: string;
      user?: { login?: string };
      pull_request?: unknown;
    }>;

    for (const issue of issues) {
      if (issue.pull_request) continue;
      const occurredAt = new Date(issue.updated_at);
      await prisma.externalActivity.upsert({
        where: {
          workspaceId_provider_type_externalId: {
            workspaceId,
            provider: "GITHUB",
            type: "ISSUE",
            externalId: `${repo}#${issue.number}`,
          },
        },
        update: {
          title: `#${issue.number}: ${issue.title}`,
          url: issue.html_url,
          author: issue.user?.login || null,
          status: issue.state,
          linkedTicketKey: extractTicketKey(issue.title),
          occurredAt,
        },
        create: {
          workspaceId,
          integrationId: integration.id,
          provider: "GITHUB",
          type: "ISSUE",
          externalId: `${repo}#${issue.number}`,
          repo,
          title: `#${issue.number}: ${issue.title}`,
          url: issue.html_url,
          author: issue.user?.login || null,
          status: issue.state,
          linkedTicketKey: extractTicketKey(issue.title),
          occurredAt,
        },
      });
      issuesSynced++;
    }
  }

  await prisma.integration.update({
    where: { id: integration.id },
    data: { lastSyncedAt: new Date(), status: "CONNECTED" },
  });

  return {
    reposSynced: Math.min(repos.length, 5),
    commitsSynced,
    prsSynced,
    issuesSynced,
  };
}

/**
 * Creates a real GitHub Issue inside the specified repository.
 */
export async function createGitHubIssue(
  workspaceId: string,
  input: {
    repo?: string;
    title: string;
    body: string;
    labels?: string[];
  }
): Promise<{ externalId: string; issueNumber: number; url: string; repo: string }> {
  const { token, integration } = await getValidAccessToken(workspaceId, "GITHUB");
  const meta = getGitHubMetadata(integration?.metadata);

  const repoRaw = input.repo || meta.defaultRepo || meta.selectedRepos?.[0];
  if (!repoRaw) {
    throw new Error(
      "No target GitHub repository selected. Choose a default repo in Integrations first."
    );
  }
  const repo = assertValidRepoFullName(repoRaw);

  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: input.title.trim(),
      body: input.body.trim(),
      ...(input.labels?.length ? { labels: input.labels } : {}),
    }),
  });

  if (!res.ok) {
    await handleGitHubResponseError(res, `issue creation (${repo})`);
  }

  const created = (await res.json()) as {
    id: number;
    number: number;
    html_url: string;
    title: string;
    state: string;
  };

  if (integration) {
    await prisma.externalActivity.upsert({
      where: {
        workspaceId_provider_type_externalId: {
          workspaceId,
          provider: "GITHUB",
          type: "ISSUE",
          externalId: `${repo}#${created.number}`,
        },
      },
      update: {
        title: `#${created.number}: ${created.title}`,
        url: created.html_url,
        status: created.state,
        occurredAt: new Date(),
      },
      create: {
        workspaceId,
        integrationId: integration.id,
        provider: "GITHUB",
        type: "ISSUE",
        externalId: `${repo}#${created.number}`,
        repo,
        title: `#${created.number}: ${created.title}`,
        url: created.html_url,
        status: created.state,
        linkedTicketKey: extractTicketKey(created.title),
        occurredAt: new Date(),
      },
    });
  }

  return {
    externalId: `${repo}#${created.number}`,
    issueNumber: created.number,
    url: created.html_url,
    repo,
  };
}
