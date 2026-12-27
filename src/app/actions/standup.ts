"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { withAiQuota } from "@/lib/rate-limit";
import { generateStructuredObject } from "@/lib/ai/provider";

const FormatsSchema = z.object({
  slackStandup: z
    .string()
    .describe("Emoji-heavy, concise bullet points for a #dev-team slack channel."),
  managerUpdate: z
    .string()
    .describe("Professional, impact-focused summary for a direct manager."),
  clientMessage: z
    .string()
    .describe("Jargon-free, reassuring update safe for external clients."),
  jiraComment: z
    .string()
    .describe("Technical, detailed update to be posted as a comment on a Jira ticket."),
  delayMessage: z
    .string()
    .describe("A professional heads-up about a potential delay, managing expectations."),
  escalation: z
    .string()
    .describe("A direct request for help from a senior engineer or DevOps to unblock."),
  qaHandoff: z
    .string()
    .describe("Clear instructions for the QA team on what to test and what to look out for."),
});

export type GeneratedFormats = z.infer<typeof FormatsSchema>;

export async function generateStandupFormats(rawNotes: string): Promise<GeneratedFormats> {
  const cleaned = rawNotes?.trim() || "";
  if (!cleaned) throw new Error("Notes are required.");
  if (cleaned.length > 20_000) throw new Error("Notes are too long (max 20,000 characters).");

  const { user, workspace } = await requireWorkspace("MEMBER");

  const object = await withAiQuota(
    { userId: user.id, workspaceId: workspace.id, feature: "STANDUP_GENERATOR" },
    async () => {
      const result = await generateStructuredObject({
        schema: FormatsSchema,
        prompt: `You are an AI communication assistant for software engineers.
Take the following rough, unformatted notes and generate 7 distinct updates tailored for different audiences.

Rough notes:
"${cleaned}"

Ensure the tone perfectly matches the intended audience for each format.`,
      });
      return {
        value: result.object,
        provider: result.provider,
        tokensUsed: result.tokensUsed,
      };
    }
  );

  await prisma.report.create({
    data: {
      workspaceId: workspace.id,
      type: "STANDUP",
      content: JSON.stringify({ input: cleaned, formats: object }),
      userId: user.id,
    },
  });

  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard");

  return object;
}
