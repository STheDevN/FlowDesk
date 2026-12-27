"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import {
  checkTeamsTranscriptAccess,
  getTeamsMetadata,
  listJoinedTeams,
  listTeamChannels,
  sendTeamsChannelMessage,
} from "@/lib/integrations/teams";
import { logAudit } from "@/lib/audit";

export async function fetchJoinedTeamsAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return listJoinedTeams(workspace.id);
}

export async function fetchTeamsChannelsAction(teamId: string) {
  const { workspace } = await requireWorkspace("MEMBER");
  return listTeamChannels(workspace.id, teamId);
}

export async function saveTeamsChannelAction(input: {
  teamId: string;
  teamName: string;
  channelId: string;
  channelName: string;
}) {
  const { user, workspace } = await requireWorkspace("ADMIN");

  const integration = await prisma.integration.findUnique({
    where: { workspaceId_provider: { workspaceId: workspace.id, provider: "TEAMS" } },
  });
  if (!integration) throw new Error("Microsoft Teams is not connected.");

  const existing = getTeamsMetadata(integration.metadata);

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      metadata: {
        ...existing,
        defaultTeamId: input.teamId,
        defaultTeamName: input.teamName,
        defaultChannelId: input.channelId,
        defaultChannelName: input.channelName,
      },
    },
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "TEAMS_CHANNEL_UPDATED",
    targetType: "INTEGRATION",
    targetId: integration.id,
    metadata: input,
  });

  revalidatePath("/dashboard/integrations");
  return input;
}

export async function sendTestTeamsMessageAction() {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const result = await sendTeamsChannelMessage(workspace.id, {
    heading: "FlowDesk Connected",
    body: `Test notification triggered by ${user.name || user.email} from workspace ${workspace.name}.`,
  });

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "TEAMS_TEST_SENT",
    targetType: "INTEGRATION",
    metadata: result,
  });

  return result;
}

export async function checkTeamsTranscriptAccessAction() {
  const { workspace } = await requireWorkspace("MEMBER");
  return checkTeamsTranscriptAccess(workspace.id);
}
