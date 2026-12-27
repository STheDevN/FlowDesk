import { NextResponse } from "next/server";
import { getCurrentUser, getActiveWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { workspace } = await getActiveWorkspace(user.id);

    const [meetings, actionItems, tickets, totalMeetings, totalActionItems, pendingApprovals] =
      await Promise.all([
        prisma.meeting.findMany({
          where: { workspaceId: workspace.id },
          orderBy: { date: "desc" },
          take: 5,
          select: {
            id: true,
            title: true,
            date: true,
            platform: true,
            source: true,
            status: true,
            confluenceUrl: true,
          },
        }),
        prisma.actionItem.findMany({
          where: { workspaceId: workspace.id },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            meeting: { select: { title: true } },
          },
        }),
        prisma.ticket.findMany({
          where: { workspaceId: workspace.id, status: { not: "DONE" } },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        prisma.meeting.count({ where: { workspaceId: workspace.id } }),
        prisma.actionItem.count({ where: { workspaceId: workspace.id } }),
        prisma.approvalItem.count({
          where: { workspaceId: workspace.id, status: "PENDING_REVIEW" },
        }),
      ]);

    return NextResponse.json({
      workspace: { id: workspace.id, name: workspace.name },
      stats: {
        totalMeetings,
        totalActionItems,
        pendingApprovals,
        openTickets: tickets.length,
      },
      recentMeetings: meetings,
      recentActionItems: actionItems,
      openTickets: tickets,
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
