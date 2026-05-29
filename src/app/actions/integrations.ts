"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function toggleIntegration(userId: string, provider: string, connect: boolean) {
  if (connect) {
    await prisma.integration.upsert({
      where: {
        userId_provider: {
          userId,
          provider
        }
      },
      update: {
        accessToken: "mock_access_token_123",
      },
      create: {
        userId,
        provider,
        accessToken: "mock_access_token_123",
      }
    });
  } else {
    await prisma.integration.delete({
      where: {
        userId_provider: {
          userId,
          provider
        }
      }
    });
  }
}

export async function exportTicketToJira(ticketId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const integration = await prisma.integration.findUnique({
    where: { userId_provider: { userId: user.id, provider: "JIRA" } }
  });

  if (!integration) {
    throw new Error("Jira is not connected. Please connect Jira in your Integrations settings.");
  }

  console.log(`[MOCK JIRA API] Pushing ticket ${ticketId} using token ${integration.accessToken}`);
  await new Promise(resolve => setTimeout(resolve, 1500));

  return { success: true };
}

export async function sendStandupToSlack(reportId: string, formatKey: string, content: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const integration = await prisma.integration.findUnique({
    where: { userId_provider: { userId: user.id, provider: "SLACK" } }
  });

  if (!integration) {
    throw new Error("Slack is not connected. Please connect Slack in your Integrations settings.");
  }

  console.log(`[MOCK SLACK WEBHOOK] Sending report ${reportId} format ${formatKey} using token ${integration.accessToken}`);
  await new Promise(resolve => setTimeout(resolve, 1500));

  return { success: true };
}

export async function exportIssueToGitHub(ticketId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const integration = await prisma.integration.findUnique({
    where: { userId_provider: { userId: user.id, provider: "GITHUB" } }
  });

  if (!integration) {
    throw new Error("GitHub is not connected. Please connect GitHub in your Integrations settings.");
  }

  console.log(`[MOCK GITHUB API] Pushing issue ${ticketId} using token ${integration.accessToken}`);
  await new Promise(resolve => setTimeout(resolve, 1500));

  return { success: true };
}

export async function sendStandupToTeams(reportId: string, formatKey: string, content: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const integration = await prisma.integration.findUnique({
    where: { userId_provider: { userId: user.id, provider: "TEAMS" } }
  });

  if (!integration) {
    throw new Error("Microsoft Teams is not connected. Please connect Teams in your Integrations settings.");
  }

  console.log(`[MOCK TEAMS API] Sending report ${reportId} format ${formatKey} using token ${integration.accessToken}`);
  await new Promise(resolve => setTimeout(resolve, 1500));

  return { success: true };
}
