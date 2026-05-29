"use server";

import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
const pdfParse = require("pdf-parse");
import mammoth from "mammoth";

export async function generateWeeklyReport() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: Please sign in.");
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. Please configure it in your environment variables to enable AI features.");
  }

  // Fetch recent data to build the context for the AI
  const actionItems = await prisma.actionItem.findMany({
    where: { ownerId: user.id },
    include: { meeting: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  // Fetch tickets generated from meetings where user is attendee
  const tickets = await prisma.ticket.findMany({
    where: {
      meeting: {
        attendees: {
          some: {
            id: user.id
          }
        }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const meetings = await prisma.meeting.findMany({
    where: { attendees: { some: { id: user.id } } },
    orderBy: { date: "desc" },
    take: 5,
  });

  // Fetch GitHub Integration to pull PRs
  const githubIntegration = await prisma.integration.findUnique({
    where: { userId_provider: { userId: user.id, provider: "GITHUB" } }
  });

  let prData = "";
  if (githubIntegration && githubIntegration.accessToken) {
    // If the token is real, we would query the GitHub API here.
    // For this demonstration, if they are connected, we mock recent PRs.
    prData = `
    Recent GitHub Pull Requests:
    - [PR-102] Implement advanced file parsing for Reports (Merged)
    - [PR-101] Migrate database to Supabase PostgreSQL (Merged)
    - [PR-100] Setup basic OAuth architecture (Closed)
    `;
  }

  // Compile the data into a prompt
  const context = `
    Recent Meetings Attended:
    ${meetings.map(m => `- ${m.title} (${m.status})`).join('\n')}

    Assigned Action Items:
    ${actionItems.map(a => `- ${a.description} [Status: ${a.status}] (From meeting: ${a.meeting.title})`).join('\n')}
    
    Recent Technical Tickets:
    ${tickets.map(t => `- [${t.issueKey}] ${t.title} [Priority: ${t.priority}, Status: ${t.status}]`).join('\n')}
    
    ${prData}
  `;

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  await checkRateLimit(user.id, "IMPACT_REPORTER");

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    prompt: `You are an AI assistant helping a software engineer write their weekly impact report to their manager. 
    Based on the following raw system data of their recent activity (including meetings, action items, tickets, and PRs), draft a concise, professional impact summary.
    
    Raw Data:
    ${context}
    
    Format the report as Markdown using the following structure:
    ### 🚀 Shipped & Impact
    (Bullet points of completed items, merged PRs, or major progress)
    
    ### 🚧 In Progress
    (Bullet points of ongoing action items or pending tickets)
    
    ### 🤝 Cross-functional
    (Bullet points of meetings attended, collaborations, or planning)
    
    Keep it brief, impactful, and focus on the value delivered. Do not include any intro/outro pleasantries.`,
  });

  // Save the report to the database
  await prisma.report.create({
    data: {
      type: "WEEKLY_IMPACT",
      title: "Weekly Impact (From Activity)",
      content: text,
      userId: user.id,
      periodStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      periodEnd: new Date(),
    }
  });

  revalidatePath("/dashboard/reports");
  return { success: true };
}

export async function generateReportFromFile(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: Please sign in.");
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing.");
  }

  const file = formData.get("file") as File | null;
  const textInput = formData.get("textInput") as string | null;

  if (!file && !textInput) {
    throw new Error("Please provide either text input or an uploaded file.");
  }

  await checkRateLimit(user.id, "IMPACT_REPORTER");

  // Extract raw text based on file type
  let fileText = "";
  let fileName = "Manual Input";

  if (file && file.size > 0) {
    fileName = file.name;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (file.name.endsWith(".pdf")) {
      const data = await pdfParse(buffer);
      fileText = data.text;
    } else if (file.name.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      fileText = result.value;
    } else {
      // Fallback for .txt or other raw formats
      fileText = buffer.toString("utf-8");
    }
  }

  const combinedText = `
    ${textInput ? `User Input Notes:\n${textInput}\n\n` : ''}
    ${fileText ? `Uploaded File Content (${fileName}):\n${fileText}` : ''}
  `.trim();

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    prompt: `You are an AI assistant helping a professional write a structured summary report from provided text and/or an uploaded document.
    
    Raw Document Text:
    ${combinedText.substring(0, 30000)} // Truncating to avoid massive token limits just in case
    
    Format the report as Markdown using the following structure:
    ### 📄 Document Overview
    (A high level summary of what the document or notes are about)
    
    ### ✨ Key Takeaways & Action Items
    (Bullet points of the most important information, action items, or data points)
    
    Keep it professional, well-formatted, and easy to read. Do not include any intro/outro pleasantries.`,
  });

  await prisma.report.create({
    data: {
      type: "WEEKLY_IMPACT",
      title: file && file.size > 0 ? `Summary of ${file.name}` : "Summary of Notes",
      content: text,
      userId: user.id,
      periodStart: new Date(),
      periodEnd: new Date(),
    }
  });

  revalidatePath("/dashboard/reports");
  return { success: true };
}
