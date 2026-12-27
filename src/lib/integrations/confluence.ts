import { getValidAccessToken } from "@/lib/integrations/vault";

export interface ConfluenceSpaceSummary {
  id: string;
  key: string;
  name: string;
  type: string;
}

export interface ConfluenceMetadata {
  siteUrl?: string;
  siteName?: string;
  defaultSpaceId?: string;
  defaultSpaceKey?: string;
  defaultSpaceName?: string;
}

export function getConfluenceMetadata(raw: unknown): ConfluenceMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  return {
    siteUrl: typeof obj.siteUrl === "string" ? obj.siteUrl : undefined,
    siteName: typeof obj.siteName === "string" ? obj.siteName : undefined,
    defaultSpaceId: typeof obj.defaultSpaceId === "string" ? obj.defaultSpaceId : undefined,
    defaultSpaceKey: typeof obj.defaultSpaceKey === "string" ? obj.defaultSpaceKey : undefined,
    defaultSpaceName: typeof obj.defaultSpaceName === "string" ? obj.defaultSpaceName : undefined,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Safely converts plain text / basic Markdown lines into Confluence Storage XHTML.
 * Always HTML-escapes text so AI or external input cannot inject unsafe markup.
 */
export function markdownToConfluenceStorage(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const parts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      parts.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }

    if (line.startsWith("### ")) {
      closeList();
      parts.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      closeList();
      parts.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) {
      closeList();
      parts.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        parts.push("<ul>");
        inList = true;
      }
      parts.push(`<li>${escapeHtml(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else {
      closeList();
      parts.push(`<p>${escapeHtml(line)}</p>`);
    }
  }

  closeList();
  return parts.join("\n") || "<p>Published from FlowDesk.</p>";
}

function confluenceHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function getConfluenceContext(workspaceId: string) {
  const { token, integration } = await getValidAccessToken(workspaceId, "CONFLUENCE");
  if (!integration || !integration.workspaceExternalId) {
    throw new Error(
      "Confluence Cloud site ID (cloudId) is missing. Please reconnect Confluence in Integrations."
    );
  }
  const meta = getConfluenceMetadata(integration.metadata);
  const cloudId = integration.workspaceExternalId;
  const baseApiUrl = `https://api.atlassian.com/ex/confluence/${cloudId}/wiki/api/v2`;
  const siteUrl = (meta.siteUrl || "").replace(/\/+$/, "");

  return { token, integration, meta, cloudId, baseApiUrl, siteUrl };
}

async function handleConfluenceError(res: Response, action: string): Promise<never> {
  if (res.status === 401) {
    throw new Error("Confluence session expired or revoked. Please reconnect Confluence.");
  }
  const body = await res.text().catch(() => "");
  throw new Error(`Confluence ${action} failed (${res.status}): ${body.slice(0, 240)}`);
}

/**
 * Lists Confluence spaces accessible to the connected Atlassian account.
 */
export async function listConfluenceSpaces(
  workspaceId: string
): Promise<ConfluenceSpaceSummary[]> {
  const { token, baseApiUrl } = await getConfluenceContext(workspaceId);

  const res = await fetch(`${baseApiUrl}/spaces?limit=50`, {
    headers: confluenceHeaders(token),
    cache: "no-store",
  });

  if (!res.ok) await handleConfluenceError(res, "space listing");

  const data = (await res.json()) as {
    results?: Array<{ id: string; key: string; name: string; type?: string }>;
  };

  return (data.results || []).map((s) => ({
    id: String(s.id),
    key: s.key,
    name: s.name,
    type: s.type || "global",
  }));
}

/**
 * Creates a new Confluence page (or updates an existing one idempotently if `existingPageId` is supplied).
 */
export async function publishConfluencePage(
  workspaceId: string,
  input: {
    spaceId?: string;
    title: string;
    markdownBody: string;
    existingPageId?: string | null;
  }
): Promise<{ pageId: string; title: string; url: string; spaceId: string }> {
  const { token, baseApiUrl, siteUrl, meta } = await getConfluenceContext(workspaceId);

  const spaceId = (input.spaceId || meta.defaultSpaceId || "").trim();
  if (!spaceId) {
    throw new Error(
      "No target Confluence space selected. Choose a default space in Integrations first."
    );
  }

  const storageValue = markdownToConfluenceStorage(input.markdownBody);
  const title = input.title.trim().slice(0, 250);

  // If updating an existing page, fetch its current version number first
  if (input.existingPageId) {
    const getRes = await fetch(
      `${baseApiUrl}/pages/${encodeURIComponent(input.existingPageId)}`,
      { headers: confluenceHeaders(token), cache: "no-store" }
    );
    if (getRes.ok) {
      const current = (await getRes.json()) as { version?: { number?: number } };
      const nextVersion = (current.version?.number || 1) + 1;

      const updateRes = await fetch(
        `${baseApiUrl}/pages/${encodeURIComponent(input.existingPageId)}`,
        {
          method: "PUT",
          headers: confluenceHeaders(token),
          body: JSON.stringify({
            id: input.existingPageId,
            status: "current",
            title,
            body: { representation: "storage", value: storageValue },
            version: { number: nextVersion, message: "Updated via FlowDesk" },
          }),
        }
      );

      if (!updateRes.ok) await handleConfluenceError(updateRes, "page update");
      const updated = (await updateRes.json()) as {
        id: string;
        title: string;
        _links?: { webui?: string; base?: string };
      };
      const base = updated._links?.base || siteUrl;
      const url = updated._links?.webui ? `${base}${updated._links.webui}` : siteUrl;

      return { pageId: String(updated.id), title: updated.title, url, spaceId };
    }
  }

  const res = await fetch(`${baseApiUrl}/pages`, {
    method: "POST",
    headers: confluenceHeaders(token),
    body: JSON.stringify({
      spaceId,
      status: "current",
      title,
      body: {
        representation: "storage",
        value: storageValue,
      },
    }),
  });

  if (!res.ok) await handleConfluenceError(res, "page creation");

  const created = (await res.json()) as {
    id: string;
    title: string;
    _links?: { webui?: string; base?: string };
  };
  const base = created._links?.base || siteUrl;
  const url = created._links?.webui ? `${base}${created._links.webui}` : siteUrl;

  return { pageId: String(created.id), title: created.title, url, spaceId };
}
