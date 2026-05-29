"use server";

import { z } from "zod";
import { generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

const MeetingResultSchema = z.object({
  title: z.string().describe("A short, descriptive title for the meeting (e.g., EcoHome Smart Hub – Final Launch Sprint)"),
  project: z.string().describe("The name of the project or feature (e.g., Hardware Launch)"),
  participants: z.array(z.string()).describe("List of people who participated in the meeting"),
  executiveSummary: z.string().describe("A brief 2-3 sentence overview of the meeting's primary goal and the overall vibe"),
  actionItems: z.array(z.object({
    task: z.string().describe("Clear, verb-led professional description of the work"),
    assignee: z.string().describe("The specific name of the person responsible"),
    deadline: z.string().describe("Date or time mentioned (convert relative dates like 'tomorrow' using current date)"),
    dependencyOrNote: z.string().describe("Mention if this task is a blocker, has a dependency, or any important note"),
  })).describe("List of action items extracted from the meeting"),
  keyDecisions: z.array(z.object({
    category: z.string().describe("The category of the decision (e.g. Procurement, Product Strategy, Software)"),
    decision: z.string().describe("The decision detail"),
  })).describe("List of finalized choices made during the meeting to prevent future circular discussions"),
  issuesAndRisks: z.array(z.object({
    category: z.string().describe("The category of the risk (e.g. Supply Chain, Legal, Marketing)"),
    risk: z.string().describe("The risk detail"),
  })).describe("List of potential red flags or risks mentioned in the meeting that could derail the project"),
  backlog: z.array(z.string()).describe("Tasks or ideas mentioned but explicitly pushed to a later date, future sprint, or after the launch"),
  nextMeeting: z.object({
    title: z.string().describe("When the team will meet again (e.g., Thursday Morning (Sprint Sync))"),
    focus: z.string().describe("The specific focus of that meeting"),
  }).describe("Next meeting details"),
  filterNote: z.string().describe("Brief note about side discussions/noise filtered from this report (e.g. 'Note: Side discussions regarding coffee machine maintenance and Sarah's email volume were filtered from this report.')"),
  tickets: z.array(z.object({
    title: z.string(),
    description: z.string(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  })).describe("Technical tickets/issues to be created"),
});

export async function processMeetingTranscript(transcript: string) {
  if (!transcript) throw new Error("Transcript is required");

  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized: Please sign in.");

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Please configure it in your environment variables to enable AI features.");
  }

  const currentDateStr = new Date().toLocaleDateString("en-US", {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  await checkRateLimit(user.id, "MEETING_AGENT");

  const { object } = await generateObject({
    model: google("gemini-2.5-flash"),
    schema: MeetingResultSchema,
    prompt: `Analyze the following meeting transcript and extract structured details. Today's date is: ${currentDateStr}.

Rules of Logic to Apply:
1. Noise Filtering: Ignore all "small talk" (coffee, weather, personal anecdotes, office gossip). If a task is mentioned but then cancelled later in the conversation, do NOT include it as an Action Item.
2. Relative Date Conversion: If the transcript says "tomorrow" and today is Oct 26, list the deadline as "Oct 27". Use today's date (${currentDateStr}) as reference.
3. Owner Attribution: Pay close attention to corrections. If Sarah says "Mike, do X" but Mike says "Actually, Elena is handling that," the owner is Elena.
4. Implicit Tasks: If a participant says "I'm blocked because I don't have the API keys," generate an action item for the person who has the keys to provide them.
5. Refinement: Convert vague speech (e.g., "I'll look into that thing") into professional language (e.g., "Investigate the root cause of [X] issue").

Transcript:
${transcript}`,
  });

  // Create the meeting record in the DB with structured JSON in the summary column
  const meeting = await prisma.meeting.create({
    data: {
      title: object.title,
      date: new Date(),
      platform: "ZOOM",
      status: "COMPLETED",
      summary: JSON.stringify(object),
      transcript,
      attendees: { connect: [{ id: user.id }] },
    }
  });

  // Resolve assignees and create ActionItems in DB
  if (object.actionItems.length > 0) {
    for (const item of object.actionItems) {
      // Find or create user for this assignee to isolate action items correctly
      const name = item.assignee;
      const email = `${name.toLowerCase().replace(/\s+/g, "")}@flowdesk.example.com`;
      
      let assigneeUser;
      
      // If the assignee matches the current user name or email prefix, use the current user
      if (name.toLowerCase() === (user.name || "").toLowerCase() || email === user.email) {
        assigneeUser = user;
      } else {
        assigneeUser = await prisma.user.findUnique({ where: { email } });
        if (!assigneeUser) {
          assigneeUser = await prisma.user.create({
            data: {
              id: `mock-${Math.random().toString(36).substring(2, 10)}`,
              name,
              email,
            }
          });
        }
      }

      await prisma.actionItem.create({
        data: {
          description: `${item.task} (Deadline: ${item.deadline || "None"}${item.dependencyOrNote ? `, Note: ${item.dependencyOrNote}` : ""})`,
          status: "PENDING",
          meetingId: meeting.id,
          ownerId: assigneeUser.id,
        }
      });
    }
  }

  // Create Tickets in DB
  if (object.tickets.length > 0) {
    await prisma.ticket.createMany({
      data: object.tickets.map(ticket => ({
        issueKey: `ENG-${Math.floor(Math.random() * 1000) + 100}`,
        title: ticket.title,
        description: ticket.description,
        priority: ticket.priority,
        status: "TODO",
        meetingId: meeting.id,
      }))
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
  return meeting.id;
}
