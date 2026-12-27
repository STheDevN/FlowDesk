"use server";

import mammoth from "mammoth";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkspace } from "@/lib/auth";
import { withAiQuota } from "@/lib/rate-limit";
import { generateMarkdownText } from "@/lib/ai/provider";

const MAX_DOC_CHARS = 30_000;

function getMaxDocBytes(): number {
  const maxMb = Number.parseInt(process.env.DOC_MAX_MB || "5", 10);
  return (Number.isFinite(maxMb) && maxMb > 0 ? maxMb : 5) * 1024 * 1024;
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  // Compatible with pdf-parse v1 and v2 class-based APIs without brittle top-level require
  const mod = (await import("pdf-parse")) as unknown as {
    default?: (data: Buffer) => Promise<{ text: string }>;
    PDFParse?: new (opts: { data: Buffer }) => {
      getText: () => Promise<{ text: string }>;
      destroy?: () => Promise<void>;
    };
  };

  if (typeof mod.PDFParse === "function") {
    const parser = new mod.PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text || "";
    } finally {
      await parser.destroy?.();
    }
  }

  if (typeof mod.default === "function") {
    const data = await mod.default(buffer);
    return data.text || "";
  }

  throw new Error("PDF parser is unavailable in this runtime. Please upload .docx or .txt.");
}

export async function generateWeeklyReport() {
  const { user, workspace } = await requireWorkspace("MEMBER");
  const periodStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const periodEnd = new Date();

  const [actionItems, tickets, meetings, githubActivities] = await Promise.all([
    prisma.actionItem.findMany({
      where: { workspaceId: workspace.id, createdAt: { gte: periodStart } },
      include: { meeting: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.ticket.findMany({
      where: { workspaceId: workspace.id, updatedAt: { gte: periodStart } },
      orderBy: { updatedAt: "desc" },
      take: 15,
    }),
    prisma.meeting.findMany({
      where: { workspaceId: workspace.id, date: { gte: periodStart } },
      orderBy: { date: "desc" },
      take: 10,
    }),
    // Real synced GitHub activity (no mocked PRs!)
    prisma.externalActivity.findMany({
      where: {
        workspaceId: workspace.id,
        provider: "GITHUB",
        occurredAt: { gte: periodStart },
      },
      orderBy: { occurredAt: "desc" },
      take: 25,
    }),
  ]);

  const context = `
Recent Meetings (${meetings.length}):
${meetings.length ? meetings.map((m) => `- ${m.title} (${m.status})`).join("\n") : "- None recorded this week"}

Action Items (${actionItems.length}):
${
  actionItems.length
    ? actionItems
        .map(
          (a) =>
            `- ${a.description} [Status: ${a.status}] (Owner: ${a.assigneeName || "Unassigned"}, Meeting: ${a.meeting.title})`
        )
        .join("\n")
    : "- None recorded this week"
}

Tickets (${tickets.length}):
${
  tickets.length
    ? tickets
        .map((t) => `- [${t.issueKey || "DRAFT"}] ${t.title} [Priority: ${t.priority}, Status: ${t.status}]`)
        .join("\n")
    : "- None updated this week"
}

Synced GitHub Activity (${githubActivities.length}):
${
  githubActivities.length
    ? githubActivities
        .map((g) => `- [${g.type}] ${g.repo || ""} ${g.title} (${g.status || "recorded"})`)
        .join("\n")
    : "- No GitHub activity synced yet (connect & sync GitHub in Integrations)"
}
  `.trim();

  const text = await withAiQuota(
    { userId: user.id, workspaceId: workspace.id, feature: "IMPACT_REPORTER" },
    async () => {
      const result = await generateMarkdownText({
        prompt: `You are an AI assistant helping a software engineer write their weekly impact report to their manager.
Use ONLY the real system data provided below — never invent pull requests, tickets, or metrics.

Raw Data:
${context}

Format the report as Markdown using:
### Shipped & Impact
(Bullet points of completed items, merged PRs, or concrete progress)

### In Progress
(Bullet points of ongoing action items or open tickets)

### Collaboration & Meetings
(Bullet points of meetings, planning, or cross-functional work)

Keep it concise and grounded in the data. Do not include intro/outro pleasantries.`,
      });
      return { value: result.text, provider: result.provider, tokensUsed: result.tokensUsed };
    }
  );

  await prisma.report.create({
    data: {
      workspaceId: workspace.id,
      type: "WEEKLY_IMPACT",
      title: "Weekly Impact (From Activity)",
      content: text,
      userId: user.id,
      periodStart,
      periodEnd,
    },
  });

  revalidatePath("/dashboard/reports");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function generateReportFromFile(formData: FormData) {
  const { user, workspace } = await requireWorkspace("MEMBER");

  const file = formData.get("file") as File | null;
  const textInput = (formData.get("textInput") as string | null)?.trim() || "";

  if ((!file || file.size === 0) && !textInput) {
    throw new Error("Please provide text notes or upload a supported file (.pdf, .docx, .txt).");
  }

  let fileText = "";
  let fileName = "Manual Input";

  if (file && file.size > 0) {
    const maxBytes = getMaxDocBytes();
    if (file.size > maxBytes) {
      throw new Error(`File exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB upload limit.`);
    }

    const lowerName = file.name.toLowerCase();
    if (!/\.(pdf|docx|txt|md)$/.test(lowerName)) {
      throw new Error("Unsupported file type. Allowed: .pdf, .docx, .txt, .md");
    }

    fileName = file.name;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (lowerName.endsWith(".pdf")) {
      fileText = await extractPdfText(buffer);
    } else if (lowerName.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      fileText = result.value;
    } else {
      fileText = buffer.toString("utf-8");
    }
  }

  const combinedText = [
    textInput ? `User Input Notes:\n${textInput}` : "",
    fileText ? `Uploaded File Content (${fileName}):\n${fileText}` : "",
  ]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, MAX_DOC_CHARS);

  const text = await withAiQuota(
    { userId: user.id, workspaceId: workspace.id, feature: "IMPACT_REPORTER" },
    async () => {
      const result = await generateMarkdownText({
        prompt: `You are an AI assistant helping an engineer write a structured summary report from notes and/or an uploaded document.

Raw Document Text:
${combinedText}

Format the report as Markdown using:
### Document Overview
(High-level summary)

### Key Takeaways & Action Items
(Bullet points of concrete information, decisions, or action items)

Keep it professional and concise. Do not include intro/outro pleasantries.`,
      });
      return { value: result.text, provider: result.provider, tokensUsed: result.tokensUsed };
    }
  );

  await prisma.report.create({
    data: {
      workspaceId: workspace.id,
      type: "WEEKLY_IMPACT",
      title: file && file.size > 0 ? `Summary of ${file.name}` : "Summary of Notes",
      content: text,
      userId: user.id,
      periodStart: new Date(),
      periodEnd: new Date(),
    },
  });

  revalidatePath("/dashboard/reports");
  revalidatePath("/dashboard");
  return { success: true };
}
