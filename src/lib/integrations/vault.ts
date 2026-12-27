import type { IntegrationProvider, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

export interface SaveIntegrationInput {
  workspaceId: string;
  userId: string;
  provider: IntegrationProvider;
  accessToken?: string | null;
  refreshToken?: string | null;
  webhookUrl?: string | null;
  tokenExpiresAt?: Date | null;
  scopes?: string | null;
  externalAccountId?: string | null;
  externalAccountName?: string | null;
  workspaceExternalId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Encrypts sensitive credentials before persisting an integration record.
 */
export async function saveEncryptedIntegration(input: SaveIntegrationInput) {
  const encryptedAccessToken = input.accessToken ? encryptSecret(input.accessToken) : undefined;
  const encryptedRefreshToken = input.refreshToken ? encryptSecret(input.refreshToken) : undefined;
  const encryptedWebhookUrl = input.webhookUrl ? encryptSecret(input.webhookUrl) : undefined;

  return prisma.integration.upsert({
    where: {
      workspaceId_provider: {
        workspaceId: input.workspaceId,
        provider: input.provider,
      },
    },
    update: {
      userId: input.userId,
      status: "CONNECTED",
      ...(encryptedAccessToken !== undefined && { accessToken: encryptedAccessToken }),
      ...(encryptedRefreshToken !== undefined && { refreshToken: encryptedRefreshToken }),
      ...(encryptedWebhookUrl !== undefined && { webhookUrl: encryptedWebhookUrl }),
      ...(input.tokenExpiresAt !== undefined && { tokenExpiresAt: input.tokenExpiresAt }),
      ...(input.scopes !== undefined && { scopes: input.scopes }),
      ...(input.externalAccountId !== undefined && { externalAccountId: input.externalAccountId }),
      ...(input.externalAccountName !== undefined && { externalAccountName: input.externalAccountName }),
      ...(input.workspaceExternalId !== undefined && { workspaceExternalId: input.workspaceExternalId }),
      ...(input.metadata !== undefined && { metadata: input.metadata }),
    },
    create: {
      workspaceId: input.workspaceId,
      userId: input.userId,
      provider: input.provider,
      status: "CONNECTED",
      accessToken: encryptedAccessToken ?? null,
      refreshToken: encryptedRefreshToken ?? null,
      webhookUrl: encryptedWebhookUrl ?? null,
      tokenExpiresAt: input.tokenExpiresAt ?? null,
      scopes: input.scopes ?? null,
      externalAccountId: input.externalAccountId ?? null,
      externalAccountName: input.externalAccountName ?? null,
      workspaceExternalId: input.workspaceExternalId ?? null,
      metadata: input.metadata,
    },
  });
}

/**
 * Loads an integration and decrypts tokens strictly for server-side API calls.
 * Never return the result of this helper to Client Components.
 */
export async function getDecryptedIntegration(
  workspaceId: string,
  provider: IntegrationProvider
) {
  const integration = await prisma.integration.findUnique({
    where: {
      workspaceId_provider: { workspaceId, provider },
    },
  });

  if (!integration) return null;

  return {
    ...integration,
    accessToken: decryptSecret(integration.accessToken),
    refreshToken: decryptSecret(integration.refreshToken),
    webhookUrl: decryptSecret(integration.webhookUrl),
  };
}

/**
 * Refreshes an Atlassian (Jira/Confluence) or Microsoft Teams OAuth token when near expiry.
 */
export async function getValidAccessToken(
  workspaceId: string,
  provider: IntegrationProvider
): Promise<{ token: string; integration: Awaited<ReturnType<typeof getDecryptedIntegration>> }> {
  const integration = await getDecryptedIntegration(workspaceId, provider);
  if (!integration || !integration.accessToken) {
    throw new Error(`${provider} is not connected. Please connect it in Integrations.`);
  }

  const expiresSoon =
    integration.tokenExpiresAt &&
    integration.tokenExpiresAt.getTime() < Date.now() + 60 * 1000;

  if (!expiresSoon) {
    return { token: integration.accessToken, integration };
  }

  if (!integration.refreshToken) {
    await prisma.integration.update({
      where: { id: integration.id },
      data: { status: "REAUTH_REQUIRED" },
    });
    throw new Error(`${provider} session expired. Please reconnect in Integrations.`);
  }

  let refreshed: { access_token: string; refresh_token?: string; expires_in?: number } | null = null;

  try {
    if (provider === "JIRA" || provider === "CONFLUENCE") {
      const clientId = process.env.ATLASSIAN_CLIENT_ID || process.env.JIRA_CLIENT_ID;
      const clientSecret = process.env.ATLASSIAN_CLIENT_SECRET || process.env.JIRA_CLIENT_SECRET;
      const res = await fetch("https://auth.atlassian.com/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "refresh_token",
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: integration.refreshToken,
        }),
      });
      if (!res.ok) throw new Error(`Atlassian refresh failed (${res.status})`);
      refreshed = await res.json();
    } else if (provider === "TEAMS") {
      const tenant = process.env.TEAMS_TENANT_ID || "common";
      const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          client_id: process.env.TEAMS_CLIENT_ID || "",
          client_secret: process.env.TEAMS_CLIENT_SECRET || "",
          refresh_token: integration.refreshToken,
        }),
      });
      if (!res.ok) throw new Error(`Teams refresh failed (${res.status})`);
      refreshed = await res.json();
    }
  } catch (err) {
    console.error(`Token refresh failed for ${provider}:`, err);
    await prisma.integration.update({
      where: { id: integration.id },
      data: { status: "REAUTH_REQUIRED" },
    });
    throw new Error(`${provider} token refresh failed. Please reconnect in Integrations.`);
  }

  if (!refreshed?.access_token) {
    return { token: integration.accessToken, integration };
  }

  const newExpiresAt = refreshed.expires_in
    ? new Date(Date.now() + refreshed.expires_in * 1000)
    : null;

  await saveEncryptedIntegration({
    workspaceId,
    userId: integration.userId,
    provider,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? integration.refreshToken,
    tokenExpiresAt: newExpiresAt,
  });

  return {
    token: refreshed.access_token,
    integration: {
      ...integration,
      accessToken: refreshed.access_token,
      tokenExpiresAt: newExpiresAt,
    },
  };
}
