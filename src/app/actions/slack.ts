"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import {
  getSlackMetadata,
  listSlackChannels,
  postSlackMessage,
} from "@/lib/integrations/slack";
import { logAudit } from "@/lib/audit";

export async function fetchSlackChannelsAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return listSlackChannels(workspace.id);
}

export async function saveSlackChannelAction(channelId: string, channelName: string) {
  const { user, workspace } = await requireWorkspace("ADMIN");

  const integration = await prisma.integration.findUnique({
    where: { workspaceId_provider: { workspaceId: workspace.id, provider: "SLACK" } },
  });
  if (!integration) {
    throw new Error("Slack is not connected.");
  }

  const existing = getSlackMetadata(integration.metadata);

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      metadata: {
        ...existing,
        defaultChannelId: channelId.trim(),
        defaultChannelName: channelName.trim(),
      },
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "SLACK_CHANNEL_UPDATED",
    targetType: "INTEGRATION",
    targetId: integration.id,
    metadata: { channelId, channelName },
  });

  revalidatePath("/dashboard/integrations");
  return { channelId, channelName };
}

export async function sendTestSlackMessageAction() {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const result = await postSlackMessage(workspace.id, {
    heading: "FlowDesk Connected",
    text: `Test notification triggered by *${user.name || user.email}* from workspace *${workspace.name}*.`,
    footer: "FlowDesk 2.0 · Slack integration check",
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "SLACK_TEST_SENT",
    targetType: "INTEGRATION",
    metadata: result,
  });

  return result;
}
