import { PrismaClient } from "@prisma/client";
import { pbkdf2Sync, randomBytes } from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  await prisma.actionItem.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.report.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.user.deleteMany();

  const user1 = await prisma.user.upsert({
    where: { email: "alex@flowdesk.example.com" },
    update: {},
    create: { id: "seed-user-1", name: "Alex Admin", email: "alex@flowdesk.example.com", role: "ADMIN" },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "priya@flowdesk.example.com" },
    update: {},
    create: { id: "seed-user-2", name: "Priya Engineer", email: "priya@flowdesk.example.com" },
  });


  const meeting = await prisma.meeting.create({
    data: {
      title: "Sprint Planning", date: new Date(), platform: "ZOOM", status: "COMPLETED",
      summary: "Planned the upcoming sprint focusing on API refactoring and auth bug fixes.",
      attendees: { connect: [{ id: user1.id }, { id: user2.id }] },
    },
  });

  await prisma.actionItem.createMany({
    data: [
      { description: "Review API refactor proposal", meetingId: meeting.id, ownerId: user1.id, status: "PENDING" },
      { description: "Fix auth bug on staging", meetingId: meeting.id, ownerId: user2.id, status: "IN_PROGRESS" },
    ],
  });

  await prisma.ticket.createMany({
    data: [
      { issueKey: "BE-892", title: "API refactor", status: "TODO", priority: "HIGH", meetingId: meeting.id },
      { issueKey: "BE-893", title: "Auth bug fix details", status: "IN_PROGRESS", priority: "URGENT", meetingId: meeting.id },
    ],
  });

  console.log("Database seeded successfully!");
}
main().catch(console.error).finally(() => prisma.$disconnect());
