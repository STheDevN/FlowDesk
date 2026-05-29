import { prisma } from "@/lib/prisma";

const RATE_LIMIT = 5; // Max 5 requests per 24 hours
const WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function checkRateLimit(userId: string, feature: string) {
  const windowStart = new Date(Date.now() - WINDOW_MS);

  const usageCount = await prisma.apiUsage.count({
    where: {
      userId,
      createdAt: {
        gte: windowStart,
      },
    },
  });

  if (usageCount >= RATE_LIMIT) {
    throw new Error("Rate limit exceeded. You have reached the maximum of 5 AI requests per day on the free tier. Please try again tomorrow.");
  }

  // If not exceeded, record the usage
  await prisma.apiUsage.create({
    data: {
      userId,
      feature,
    },
  });
}
