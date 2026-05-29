import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const meetings = await prisma.meeting.findMany({
      orderBy: { date: 'desc' },
      take: 5,
    });

    const actionItems = await prisma.actionItem.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        meeting: { select: { title: true } }
      }
    });

    const tickets = await prisma.ticket.findMany({
      where: { status: { not: "DONE" } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const totalMeetings = await prisma.meeting.count();
    const totalActionItems = await prisma.actionItem.count();

    return NextResponse.json({
      stats: {
        totalMeetings,
        totalActionItems,
        hoursSaved: (totalMeetings * 0.6).toFixed(1), // Fake calculation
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
