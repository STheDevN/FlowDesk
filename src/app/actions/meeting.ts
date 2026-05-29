"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";

export async function createMeetingAction(formData: FormData) {
  const title = formData.get("title") as string;
  const platform = formData.get("platform") as string || "ZOOM";
  
  if (!title) return { error: "Title is required" };

  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: "Unauthorized: Please log in." };
    }

    const meeting = await prisma.meeting.create({
      data: {
        title,
        date: new Date(),
        platform,
        status: "COMPLETED",
        summary: `Auto-generated summary for ${title}`,
        attendees: { connect: [{ id: user.id }] },
      }
    });

    // Simulate generating action items
    await prisma.actionItem.create({
      data: {
        description: `Follow up on ${title} discussion`,
        status: "PENDING",
        meetingId: meeting.id,
        ownerId: user.id
      }
    });

    revalidatePath("/dashboard");
    return { success: true, meetingId: meeting.id };
  } catch (error) {
    console.error("Failed to create meeting", error);
    return { error: "Failed to create meeting" };
  }
}

