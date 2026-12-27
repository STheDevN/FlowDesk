"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { withAiQuota } from "@/lib/rate-limit";
import { generateStructuredObject, transcribeAudioWithGroq } from "@/lib/ai/provider";
import { logAudit } from "@/lib/audit";

const MeetingResultSchema = z.object({
  title: z
    .string()
    .describe("A short, descriptive title for the meeting (e.g., API Refactor Sprint Planning)"),
  project: z.string().describe("The name of the project or feature"),
  participants: z.array(z.string()).describe("List of people who participated in the meeting"),
  executiveSummary: z
    .string()
    .describe("A brief 2-3 sentence overview of the meeting's primary goal and outcome"),
  actionItems: z
    .array(
      z.object({
        task: z.string().describe("Clear, verb-led professional description of the work"),
        assignee: z.string().describe("Specific name of the responsible person"),
        deadline: z
          .string()
          .describe("Date or time mentioned (convert relative dates using current date)"),
        dependencyOrNote: z
          .string()
          .describe("Mention blockers, dependencies, or important notes"),
      })
    )
    .describe("Action items extracted from the meeting"),
  keyDecisions: z
    .array(
      z.object({
        category: z.string().describe("Category of decision (e.g., Architecture, Product)"),
        decision: z.string().describe("The decision detail"),
      })
    )
    .describe("Finalized choices made during the meeting"),
  issuesAndRisks: z
    .array(
      z.object({
        category: z.string().describe("Category of the risk"),
        risk: z.string().describe("The risk detail"),
      })
    )
    .describe("Potential red flags or risks mentioned"),
  backlog: z
    .array(z.string())
    .describe("Tasks or ideas deferred to a later sprint or future date"),
  nextMeeting: z
    .object({
      title: z.string().describe("When the team will meet again"),
      focus: z.string().describe("Specific focus of that meeting"),
    })
    .describe("Next meeting details"),
  filterNote: z
    .string()
    .describe("Brief note about small talk or cancelled discussions filtered out"),
  tickets: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
      })
    )
    .describe("Technical tickets/issues to be drafted for human approval"),
});

const MAX_TRANSCRIPT_CHARS = 80_000;

export async function processMeetingTranscript(
  transcript: string,
  options?: {
    platform?: string;
    source?: "PASTE" | "AUDIO_UPLOAD" | "TEAMS_IMPORT";
    consentConfirmed?: boolean;
  }
) {
  const cleaned = transcript?.trim() || "";
  if (!cleaned) throw new Error("Transcript is required.");
  if (cleaned.length > MAX_TRANSCRIPT_CHARS) {
    throw new Error(`Transcript is too long (max ${MAX_TRANSCRIPT_CHARS} characters).`);
  }
  if (!options?.consentConfirmed) {
    throw new Error(
      "Please confirm participant consent before processing this meeting content."
    );
  }

  const { user, workspace } = await requireWorkspace("MEMBER");

  const currentDateStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const object = await withAiQuota(
    { userId: user.id, workspaceId: workspace.id, feature: "MEETING_AGENT" },
    async () => {
      const result = await generateStructuredObject({
        schema: MeetingResultSchema,
        prompt: `Analyze the following meeting transcript and extract structured engineering operations details. Today's date is: ${currentDateStr}.

Rules:
1. Noise Filtering: Ignore small talk. Exclude tasks that were cancelled later in the discussion.
2. Relative Date Conversion: Convert relative dates (e.g., "tomorrow") using today's date (${currentDateStr}).
3. Owner Attribution: Respect corrections in ownership when someone reassigns a task.
4. Implicit Tasks: If someone is blocked waiting on another person, capture an action item for the unblocker.
5. Refinement: Rewrite vague speech into crisp, verb-led professional descriptions.

Transcript:
${cleaned}`,
      });
      return {
        value: result.object,
        provider: result.provider,
        tokensUsed: result.tokensUsed,
      };
    }
  );

  // Load real workspace members so assignees can match real users WITHOUT creating fake User rows
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: workspace.id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const meeting = await prisma.meeting.create({
    data: {
      workspaceId: workspace.id,
      title: object.title,
      date: new Date(),
      platform: options?.platform || "MANUAL",
      source: options?.source || "PASTE",
      status: "COMPLETED",
      summary: JSON.stringify(object),
      transcript: cleaned,
      consentConfirmedAt: new Date(),
      consentConfirmedById: user.id,
      attendees: { connect: [{ id: user.id }] },
    },
  });

  if (object.actionItems.length > 0) {
    await prisma.actionItem.createMany({
      data: object.actionItems.map((item) => {
        const lowerAssignee = item.assignee.trim().toLowerCase();
        const matched = members.find(
          (m) =>
            (m.user.name && m.user.name.toLowerCase() === lowerAssignee) ||
            m.user.email.toLowerCase().split("@")[0] === lowerAssignee
        );

        return {
          workspaceId: workspace.id,
          meetingId: meeting.id,
          assigneeName: item.assignee.trim(),
          ownerId: matched?.user.id ?? null,
          status: "PENDING",
          description: `${item.task} (Deadline: ${item.deadline || "None"}${
            item.dependencyOrNote ? `, Note: ${item.dependencyOrNote}` : ""
          })`,
        };
      }),
    });
  }

  if (object.tickets.length > 0) {
    const existingCount = await prisma.ticket.count({ where: { workspaceId: workspace.id } });
    await prisma.ticket.createMany({
      data: object.tickets.map((ticket, index) => ({
        workspaceId: workspace.id,
        issueKey: `FD-${existingCount + index + 1}`,
        title: ticket.title,
        description: ticket.description,
        priority: ticket.priority,
        status: "TODO",
        platform: "JIRA",
        meetingId: meeting.id,
      })),
    });
  }

  await logAudit({
    workspaceId: workspace.id,
    userId: user.id,
    action: "MEETING_PROCESSED",
    targetType: "MEETING",
    targetId: meeting.id,
    metadata: {
      source: options?.source || "PASTE",
      actionItems: object.actionItems.length,
      ticketsDrafted: object.tickets.length,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
  return meeting.id;
}

/**
 * Input Method 2 (₹0 MVP): Upload an audio recording, transcribe via Groq Whisper,
 * and feed the transcript into the exact same structured extraction pipeline.
 */
export async function processMeetingAudio(formData: FormData) {
  const consentConfirmed = formData.get("consentConfirmed") === "true";
  if (!consentConfirmed) {
    throw new Error(
      "Please confirm participant consent before uploading or transcribing audio."
    );
  }

  const file = formData.get("audio") as File | null;
  if (!file || file.size === 0) {
    throw new Error("Please select an audio file to transcribe.");
  }

  const { user, workspace } = await requireWorkspace("MEMBER");

  const transcript = await withAiQuota(
    { userId: user.id, workspaceId: workspace.id, feature: "TRANSCRIPTION" },
    async () => {
      const result = await transcribeAudioWithGroq(file);
      return { value: result.text, provider: result.provider };
    }
  );

  return processMeetingTranscript(transcript, {
    platform: "AUDIO",
    source: "AUDIO_UPLOAD",
    consentConfirmed: true,
  });
}
