import { prisma } from "@/lib/prisma";

const WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

function getDailyLimit(): number {
  const parsed = Number.parseInt(process.env.AI_DAILY_LIMIT_PER_USER || "10", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

export interface QuotaSnapshot {
  used: number;
  limit: number;
  remaining: number;
}

/**
 * Returns the caller's successful AI usage over the rolling 24-hour window.
 * Failed provider calls never count against the user's quota.
 */
export async function getQuotaSnapshot(userId: string): Promise<QuotaSnapshot> {
  const limit = getDailyLimit();
  const windowStart = new Date(Date.now() - WINDOW_MS);

  const used = await prisma.apiUsage.count({
    where: {
      userId,
      status: "SUCCESS",
      createdAt: { gte: windowStart },
    },
  });

  return { used, limit, remaining: Math.max(0, limit - used) };
}

/**
 * Verifies quota BEFORE calling an AI provider (without consuming it yet).
 */
export async function assertQuotaAvailable(userId: string): Promise<QuotaSnapshot> {
  const snapshot = await getQuotaSnapshot(userId);
  if (snapshot.remaining <= 0) {
    throw new Error(
      `Daily free-tier AI limit reached (${snapshot.limit} successful requests per 24h). Please try again tomorrow.`
    );
  }
  return snapshot;
}

/**
 * Records usage after an AI call completes. Only `SUCCESS` rows count toward the quota.
 */
export async function recordAiUsage(input: {
  userId: string;
  workspaceId: string;
  feature: string;
  provider: string;
  status: "SUCCESS" | "FAILED";
  tokensUsed?: number;
}) {
  try {
    await prisma.apiUsage.create({
      data: {
        userId: input.userId,
        workspaceId: input.workspaceId,
        feature: input.feature,
        provider: input.provider,
        status: input.status,
        tokensUsed: input.tokensUsed,
      },
    });
  } catch (err) {
    console.error("Failed to record AI usage:", err);
  }
}

/**
 * Convenience wrapper: checks quota, runs the AI operation, and records SUCCESS/FAILED accurately.
 */
export async function withAiQuota<T>(
  ctx: { userId: string; workspaceId: string; feature: string },
  fn: () => Promise<{ value: T; provider: string; tokensUsed?: number }>
): Promise<T> {
  await assertQuotaAvailable(ctx.userId);
  try {
    const result = await fn();
    await recordAiUsage({
      userId: ctx.userId,
      workspaceId: ctx.workspaceId,
      feature: ctx.feature,
      provider: result.provider,
      status: "SUCCESS",
      tokensUsed: result.tokensUsed,
    });
    return result.value;
  } catch (err) {
    await recordAiUsage({
      userId: ctx.userId,
      workspaceId: ctx.workspaceId,
      feature: ctx.feature,
      provider: "UNKNOWN",
      status: "FAILED",
    });
    throw err;
  }
}
