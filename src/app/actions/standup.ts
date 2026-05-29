"use server";

import { z } from "zod";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

const FormatsSchema = z.object({
  slackStandup: z.string().describe("Emoji-heavy, concise bullet points for a #dev-team slack channel."),
  managerUpdate: z.string().describe("Professional, impact-focused summary for a direct manager."),
  clientMessage: z.string().describe("Jargon-free, reassuring update safe for external clients."),
  jiraComment: z.string().describe("Technical, detailed update to be posted as a comment on a Jira ticket."),
  delayMessage: z.string().describe("A professional heads-up about a potential delay, managing expectations."),
  escalation: z.string().describe("A direct request for help from a senior engineer or DevOps to unblock."),
  qaHandoff: z.string().describe("Clear instructions for the QA team on what to test and what to look out for."),
});

export type GeneratedFormats = z.infer<typeof FormatsSchema>;

export async function generateStandupFormats(rawNotes: string): Promise<GeneratedFormats> {
  if (!rawNotes) throw new Error("Notes are required");

  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized: Please sign in.");

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Please configure it in your environment variables to enable AI features.");
  }

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  await checkRateLimit(user.id, "STANDUP_GENERATOR");

  const { object } = await generateObject({
    model: google("gemini-2.5-flash"),
    schema: FormatsSchema,
    prompt: `You are an AI communication assistant for software engineers. 
    Take the following rough, unformatted notes and generate 7 distinct updates tailored for different audiences.
    
    Rough notes:
    "${rawNotes}"
    
    Ensure the tone perfectly matches the intended audience for each format.`,
  });

  // Save to DB as a STANDUP report
  await prisma.report.create({
    data: {
      type: "STANDUP",
      content: JSON.stringify({ input: rawNotes, formats: object }),
      userId: user.id,
    },
  });

  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard");

  return object;
}
