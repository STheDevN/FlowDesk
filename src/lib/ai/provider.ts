import { generateObject, generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { z } from "zod";

export type AiProviderName = "GROQ" | "GEMINI";

interface ProviderEntry {
  name: AiProviderName;
  getModel: () => Parameters<typeof generateText>[0]["model"];
}

function getConfiguredProviders(): ProviderEntry[] {
  const providers: ProviderEntry[] = [];

  if (process.env.GROQ_API_KEY) {
    // Use Groq's OpenAI-compatible Chat Completions API via @ai-sdk/openai v3 (matches ai@6 LanguageModelV3)
    const groq = createOpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
    });
    const modelId = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    providers.push({ name: "GROQ", getModel: () => groq.chat(modelId) });
  }

  if (process.env.GEMINI_API_KEY) {
    const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY });
    const modelId = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    providers.push({ name: "GEMINI", getModel: () => google(modelId) });
  }

  if (providers.length === 0) {
    throw new Error(
      "No AI provider configured. Set GROQ_API_KEY (primary) and/or GEMINI_API_KEY (fallback) in your environment."
    );
  }

  return providers;
}

/**
 * Generates a Zod-validated structured object, trying Groq first and falling back to Gemini.
 */
export async function generateStructuredObject<T extends z.ZodTypeAny>(input: {
  schema: T;
  prompt: string;
}): Promise<{ object: z.infer<T>; provider: AiProviderName; tokensUsed?: number }> {
  const providers = getConfiguredProviders();
  let lastError: unknown = null;

  for (const entry of providers) {
    try {
      const result = await generateObject({
        model: entry.getModel(),
        schema: input.schema,
        prompt: input.prompt,
      });

      return {
        object: result.object as z.infer<T>,
        provider: entry.name,
        tokensUsed: result.usage?.totalTokens,
      };
    } catch (err) {
      lastError = err;
      console.warn(`AI provider ${entry.name} failed (structured), trying fallback...`, err);
    }
  }

  const msg =
    lastError instanceof Error ? lastError.message : "All configured AI providers failed.";
  throw new Error(`AI generation failed: ${msg}`);
}

/**
 * Generates Markdown/plain text, trying Groq first and falling back to Gemini.
 */
export async function generateMarkdownText(input: {
  prompt: string;
}): Promise<{ text: string; provider: AiProviderName; tokensUsed?: number }> {
  const providers = getConfiguredProviders();
  let lastError: unknown = null;

  for (const entry of providers) {
    try {
      const result = await generateText({
        model: entry.getModel(),
        prompt: input.prompt,
      });

      return {
        text: result.text,
        provider: entry.name,
        tokensUsed: result.usage?.totalTokens,
      };
    } catch (err) {
      lastError = err;
      console.warn(`AI provider ${entry.name} failed (text), trying fallback...`, err);
    }
  }

  const msg =
    lastError instanceof Error ? lastError.message : "All configured AI providers failed.";
  throw new Error(`AI generation failed: ${msg}`);
}

/**
 * Transcribes an uploaded audio file using Groq's free-tier Whisper endpoint.
 */
export async function transcribeAudioWithGroq(file: File): Promise<{
  text: string;
  provider: AiProviderName;
}> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is required for audio transcription on the ₹0 tier. Paste a transcript instead or configure GROQ_API_KEY."
    );
  }

  const maxMb = Number.parseInt(process.env.TRANSCRIPTION_MAX_MB || "25", 10);
  const maxBytes = (Number.isFinite(maxMb) && maxMb > 0 ? maxMb : 25) * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`Audio file exceeds the ${maxMb} MB free-tier limit.`);
  }

  const allowedExt = /\.(mp3|mp4|mpeg|mpga|m4a|wav|webm|ogg|flac)$/i;
  if (!allowedExt.test(file.name)) {
    throw new Error(
      "Unsupported audio format. Allowed: mp3, m4a, wav, webm, ogg, flac, mp4, mpeg."
    );
  }

  const form = new FormData();
  form.append("file", file, file.name);
  form.append("model", "whisper-large-v3-turbo");
  form.append("response_format", "json");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Audio transcription failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { text?: string };
  if (!data.text || !data.text.trim()) {
    throw new Error("Transcription returned empty text.");
  }

  return { text: data.text.trim(), provider: "GROQ" };
}
