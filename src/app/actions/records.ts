"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";

// ── Meeting Actions ──

export async function deleteMeeting(meetingId: string) {
  const { workspace } = await requireWorkspace("MEMBER");

  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, workspaceId: workspace.id },
  });
  if (!meeting) throw new Error("Meeting not found");

  await prisma.meeting.delete({ where: { id: meeting.id } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
}

export async function renameMeeting(meetingId: string, newTitle: string) {
  const { workspace } = await requireWorkspace("MEMBER");
  if (!newTitle.trim()) throw new Error("Title cannot be empty");

  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, workspaceId: workspace.id },
  });
  if (!meeting) throw new Error("Meeting not found");

  await prisma.meeting.update({
    where: { id: meeting.id },
    data: { title: newTitle.trim() },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/simulate");
}

// ── Report Actions (Standup + Impact) ──

export async function deleteReport(reportId: string) {
  const { workspace } = await requireWorkspace("MEMBER");

  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId: workspace.id },
  });
  if (!report) throw new Error("Report not found");

  await prisma.report.delete({ where: { id: report.id } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard/reports");
}

export async function renameReport(reportId: string, newTitle: string) {
  const { workspace } = await requireWorkspace("MEMBER");
  if (!newTitle.trim()) throw new Error("Title cannot be empty");

  const report = await prisma.report.findFirst({
    where: { id: reportId, workspaceId: workspace.id },
  });
  if (!report) throw new Error("Report not found");

  await prisma.report.update({
    where: { id: report.id },
    data: { title: newTitle.trim() },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/standup");
  revalidatePath("/dashboard/reports");
}
