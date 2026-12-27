"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";

export async function createMeetingAction(formData: FormData) {
  const title = ((formData.get("title") as string) || "").trim();
  const platform = ((formData.get("platform") as string) || "MANUAL").trim();

  if (!title) return { error: "Title is required" };

  try {
    const { user, workspace } = await requireWorkspace("MEMBER");

    const meeting = await prisma.meeting.create({
      data: {
        workspaceId: workspace.id,
        title,
        date: new Date(),
        platform,
        source: "PASTE",
        status: "COMPLETED",
        summary: `Manual meeting record created for ${title}`,
        attendees: { connect: [{ id: user.id }] },
      },
    });

    await prisma.actionItem.create({
      data: {
        workspaceId: workspace.id,
        description: `Follow up on ${title} discussion`,
        assigneeName: user.name || user.email,
        status: "PENDING",
        meetingId: meeting.id,
        ownerId: user.id,
      },
    });

    revalidatePath("/dashboard");
    return { success: true, meetingId: meeting.id };
  } catch (error) {
    console.error("Failed to create meeting:", error);
    return { error: "Failed to create meeting" };
  }
}
