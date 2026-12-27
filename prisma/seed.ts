import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_SEED !== "true") {
    throw new Error("Refusing to run seed script in production without ALLOW_PROD_SEED=true");
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD || "FlowDeskDemo#2026";
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const user = await prisma.user.upsert({
    where: { email: "alex@flowdesk.example.com" },
    update: { name: "Alex Admin" },
    create: {
      name: "Alex Admin",
      email: "alex@flowdesk.example.com",
      passwordHash,
      role: "ADMIN",
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: "flowdesk-demo" },
    update: {},
    create: {
      name: "FlowDesk Demo Workspace",
      slug: "flowdesk-demo",
    },
  });

  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
    update: { role: "OWNER" },
    create: { workspaceId: workspace.id, userId: user.id, role: "OWNER" },
  });

  const existingMeetings = await prisma.meeting.count({ where: { workspaceId: workspace.id } });
  if (existingMeetings === 0) {
    const meeting = await prisma.meeting.create({
      data: {
        workspaceId: workspace.id,
        title: "Sprint Planning",
        date: new Date(),
        platform: "MANUAL",
        source: "PASTE",
        status: "COMPLETED",
        summary: "Planned the upcoming sprint focusing on API refactoring and auth bug fixes.",
        attendees: { connect: [{ id: user.id }] },
      },
    });

    await prisma.actionItem.createMany({
      data: [
        {
          workspaceId: workspace.id,
          description: "Review API refactor proposal",
          assigneeName: "Alex Admin",
          meetingId: meeting.id,
          ownerId: user.id,
          status: "PENDING",
        },
        {
          workspaceId: workspace.id,
          description: "Fix auth redirect loop on staging",
          assigneeName: "Priya Engineer",
          meetingId: meeting.id,
          status: "IN_PROGRESS",
        },
      ],
    });

    await prisma.ticket.createMany({
      data: [
        {
          workspaceId: workspace.id,
          issueKey: "FD-101",
          title: "API refactor",
          status: "TODO",
          priority: "HIGH",
          platform: "JIRA",
          meetingId: meeting.id,
        },
        {
          workspaceId: workspace.id,
          issueKey: "FD-102",
          title: "Auth redirect loop fix",
          status: "IN_PROGRESS",
          priority: "URGENT",
          platform: "JIRA",
          meetingId: meeting.id,
        },
      ],
    });
  }

  console.log("Database seeded safely (idempotent). Demo user: alex@flowdesk.example.com");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
