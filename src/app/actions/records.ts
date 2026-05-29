"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// ── Meeting Actions ──

export async function deleteMeeting(meetingId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  // Verify ownership
  const meeting = await prisma.meeting.findFirst({
    where: {
      id: meetingId,
      attendees: { some: { id: user.id } },
    },
  });
  if (!meeting) throw new Error("Meeting not found");

  await prisma.meeting.delete({ where: { id: meetingId } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
}

export async function renameMeeting(meetingId: string, newTitle: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  if (!newTitle.trim()) throw new Error("Title cannot be empty");

  const meeting = await prisma.meeting.findFirst({
    where: {
      id: meetingId,
      attendees: { some: { id: user.id } },
    },
  });
  if (!meeting) throw new Error("Meeting not found");

  await prisma.meeting.update({
    where: { id: meetingId },
    data: { title: newTitle.trim() },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
}

// ── Report Actions (Standup + Impact) ──

export async function deleteReport(reportId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const report = await prisma.report.findFirst({
    where: { id: reportId, userId: user.id },
  });
  if (!report) throw new Error("Report not found");

  await prisma.report.delete({ where: { id: reportId } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard/reports");
}

export async function renameReport(reportId: string, newTitle: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  if (!newTitle.trim()) throw new Error("Title cannot be empty");

  const report = await prisma.report.findFirst({
    where: { id: reportId, userId: user.id },
  });
  if (!report) throw new Error("Report not found");

  await prisma.report.update({
    where: { id: reportId },
    data: { title: newTitle.trim() },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard/reports");
}
