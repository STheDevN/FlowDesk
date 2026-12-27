import { prisma } from "@/lib/prisma";
import { getValidAccessToken } from "@/lib/integrations/vault";

export interface JiraProjectSummary {
  id: string;
  key: string;
  name: string;
  projectTypeKey: string;
}

export interface JiraMetadata {
  siteUrl?: string;
  siteName?: string;
  defaultProjectKey?: string;
  defaultProjectName?: string;
  defaultIssueType?: string;
}

export function getJiraMetadata(raw: unknown): JiraMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  return {
    siteUrl: typeof obj.siteUrl === "string" ? obj.siteUrl : undefined,
    siteName: typeof obj.siteName === "string" ? obj.siteName : undefined,
    defaultProjectKey:
      typeof obj.defaultProjectKey === "string" ? obj.defaultProjectKey : undefined,
    defaultProjectName:
      typeof obj.defaultProjectName === "string" ? obj.defaultProjectName : undefined,
    defaultIssueType:
      typeof obj.defaultIssueType === "string" ? obj.defaultIssueType : "Task",
  };
}

/**
 * Converts plain text into minimal valid Atlassian Document Format (ADF),
 * required by Jira Cloud REST API v3 for descriptions and comments.
 */
function textToAdf(text: string) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    type: "doc",
    version: 1,
    content: (paragraphs.length > 0 ? paragraphs : [""]).map((paragraph) => ({
      type: "paragraph",
      content: paragraph
        ? [{ type: "text", text: paragraph }]
        : [],
    })),
  };
}

function mapPriorityToJira(priority?: string): string {
  switch ((priority || "MEDIUM").toUpperCase()) {
    case "URGENT":
      return "Highest";
    case "HIGH":
      return "High";
    case "LOW":
      return "Low";
    default:
      return "Medium";
  }
}

function mapJiraStatusToLocal(statusCategoryKey?: string, statusName?: string): "TODO" | "IN_PROGRESS" | "DONE" {
  const key = (statusCategoryKey || "").toLowerCase();
  const name = (statusName || "").toLowerCase();
  if (key === "done" || name.includes("done") || name.includes("closed") || name.includes("resolved")) {
    return "DONE";
  }
  if (key === "indeterminate" || name.includes("progress") || name.includes("review")) {
    return "IN_PROGRESS";
  }
  return "TODO";
}

function jiraHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function getJiraContext(workspaceId: string) {
  const { token, integration } = await getValidAccessToken(workspaceId, "JIRA");
  if (!integration || !integration.workspaceExternalId) {
    throw new Error(
      "Jira Cloud site ID (cloudId) is missing. Please reconnect Jira in Integrations."
    );
  }
  const meta = getJiraMetadata(integration.metadata);
  const cloudId = integration.workspaceExternalId;
  const baseApiUrl = `https://api.atlassian.com/ex/jira/${cloudId}/rest/api/3`;
  const siteUrl = (meta.siteUrl || "").replace(/\/+$/, "");

  return { token, integration, meta, cloudId, baseApiUrl, siteUrl };
}

async function handleJiraError(res: Response, action: string): Promise<never> {
  if (res.status === 401) {
    throw new Error("Jira session expired or revoked. Please reconnect Jira.");
  }
  const body = await res.text().catch(() => "");
  throw new Error(`Jira ${action} failed (${res.status}): ${body.slice(0, 240)}`);
}

/**
 * Lists Jira Cloud projects accessible to the connected Atlassian account.
 */
export async function listJiraProjects(workspaceId: string): Promise<JiraProjectSummary[]> {
  const { token, baseApiUrl } = await getJiraContext(workspaceId);

  const res = await fetch(`${baseApiUrl}/project/search?maxResults=50&orderBy=name`, {
    headers: jiraHeaders(token),
    cache: "no-store",
  });

  if (!res.ok) await handleJiraError(res, "project listing");

  const data = (await res.json()) as {
    values?: Array<{ id: string; key: string; name: string; projectTypeKey?: string }>;
  };

  return (data.values || []).map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    projectTypeKey: p.projectTypeKey || "software",
  }));
}

/**
 * Creates a real Jira Cloud issue via REST API v3.
 */
export async function createJiraIssue(
  workspaceId: string,
  input: {
    projectKey?: string;
    issueType?: string;
    summary: string;
    description?: string;
    priority?: string;
  }
): Promise<{ externalId: string; issueKey: string; url: string; projectKey: string }> {
  const { token, baseApiUrl, siteUrl, meta } = await getJiraContext(workspaceId);

  const projectKey = (input.projectKey || meta.defaultProjectKey || "").trim().toUpperCase();
  if (!projectKey) {
    throw new Error(
      "No target Jira project selected. Choose a default project in Integrations first."
    );
  }
  if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(projectKey)) {
    throw new Error(`Invalid Jira project key: "${projectKey}".`);
  }

  const issueTypeName = input.issueType?.trim() || meta.defaultIssueType || "Task";
  const bodyText = [
    (input.description || "").trim(),
    "Created via FlowDesk (human-approved).",
  ]
    .filter(Boolean)
    .join("\n\n");

  const fields: Record<string, unknown> = {
    project: { key: projectKey },
    summary: input.summary.trim().slice(0, 250),
    description: textToAdf(bodyText),
    issuetype: { name: issueTypeName },
    priority: { name: mapPriorityToJira(input.priority) },
  };

  let res = await fetch(`${baseApiUrl}/issue`, {
    method: "POST",
    headers: jiraHeaders(token),
    body: JSON.stringify({ fields }),
  });

  // Some free/team-managed Jira projects omit priority field from the create screen; retry without priority
  if (res.status === 400) {
    const errText = await res.clone().text().catch(() => "");
    if (errText.toLowerCase().includes("priority")) {
      delete fields.priority;
      res = await fetch(`${baseApiUrl}/issue`, {
        method: "POST",
        headers: jiraHeaders(token),
        body: JSON.stringify({ fields }),
      });
    }
  }

  if (!res.ok) await handleJiraError(res, `issue creation (${projectKey})`);

  const created = (await res.json()) as { id: string; key: string; self: string };
  const url = siteUrl ? `${siteUrl}/browse/${created.key}` : created.self;

  return {
    externalId: created.id,
    issueKey: created.key,
    url,
    projectKey,
  };
}

/**
 * Posts a comment (ADF formatted) to an existing Jira Cloud issue.
 */
export async function addJiraComment(
  workspaceId: string,
  issueKey: string,
  commentText: string
): Promise<{ commentId: string; url: string }> {
  const { token, baseApiUrl, siteUrl } = await getJiraContext(workspaceId);
  const key = issueKey.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}-\d+$/.test(key)) {
    throw new Error(`Invalid Jira issue key: "${issueKey}". Expected format like PROJ-123.`);
  }

  const res = await fetch(`${baseApiUrl}/issue/${encodeURIComponent(key)}/comment`, {
    method: "POST",
    headers: jiraHeaders(token),
    body: JSON.stringify({
      body: textToAdf(commentText.trim()),
    }),
  });

  if (!res.ok) await handleJiraError(res, `comment on ${key}`);
  const data = (await res.json()) as { id: string };

  return {
    commentId: data.id,
    url: siteUrl ? `${siteUrl}/browse/${key}` : "",
  };
}

/**
 * Pulls recently updated issues from the selected Jira project and updates local Ticket statuses.
 */
export async function syncJiraIssues(
  workspaceId: string,
  projectKeyOverride?: string
): Promise<{ projectKey: string; fetched: number; localTicketsUpdated: number }> {
  const { token, baseApiUrl, siteUrl, integration, meta } = await getJiraContext(workspaceId);
  const projectKey = (projectKeyOverride || meta.defaultProjectKey || "").trim().toUpperCase();
  if (!projectKey) {
    throw new Error("Select a default Jira project in Integrations before syncing.");
  }

  const jql = `project = "${projectKey}" ORDER BY updated DESC`;
  const res = await fetch(
    `${baseApiUrl}/search/jql?jql=${encodeURIComponent(jql)}&maxResults=30&fields=summary,status,priority,updated`,
    { headers: jiraHeaders(token), cache: "no-store" }
  );

  if (!res.ok) await handleJiraError(res, `issue sync (${projectKey})`);

  const data = (await res.json()) as {
    issues?: Array<{
      id: string;
      key: string;
      fields: {
        summary: string;
        status?: { name?: string; statusCategory?: { key?: string } };
        updated?: string;
      };
    }>;
  };

  const issues = data.issues || [];
  let localTicketsUpdated = 0;

  for (const issue of issues) {
    const mappedStatus = mapJiraStatusToLocal(
      issue.fields.status?.statusCategory?.key,
      issue.fields.status?.name
    );

    const updated = await prisma.ticket.updateMany({
      where: {
        workspaceId,
        OR: [{ issueKey: issue.key }, { externalId: issue.id }],
      },
      data: {
        status: mappedStatus,
        ...(siteUrl ? { url: `${siteUrl}/browse/${issue.key}` } : {}),
      },
    });
    localTicketsUpdated += updated.count;
  }

  await prisma.integration.update({
    where: { id: integration.id },
    data: { lastSyncedAt: new Date(), status: "CONNECTED" },
  });

  return {
    projectKey,
    fetched: issues.length,
    localTicketsUpdated,
  };
}
