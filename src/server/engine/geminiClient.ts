import type { ChatMessage } from '../../shared/types.js';

export interface GeminiGeneratedPayload {
  dialogue: string;
  internalCue: string;
  memoryNote: string;
}

export async function generateWithGemini(
  systemPrompt: string,
  history: ChatMessage[],
  latestUserMessage: string
): Promise<GeminiGeneratedPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  // Keep last 14 turns to preserve full interrogation memory cleanly
  const recentHistory = history
    .filter((m) => m.sender === 'detective' || m.sender === 'suspect')
    .slice(-14)
    .map((m) => ({
      role: m.sender === 'detective' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: latestUserMessage }],
    },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.82,
          topP: 0.92,
          maxOutputTokens: 500,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) return null;

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as Partial<GeminiGeneratedPayload>;
    if (!parsed.dialogue || typeof parsed.dialogue !== 'string') {
      return null;
    }

    return {
      dialogue: parsed.dialogue.trim(),
      internalCue:
        typeof parsed.internalCue === 'string' && parsed.internalCue.trim()
          ? parsed.internalCue.trim()
          : 'Keeps eye contact carefully.',
      memoryNote:
        typeof parsed.memoryNote === 'string' && parsed.memoryNote.trim()
          ? parsed.memoryNote.trim()
          : parsed.dialogue.slice(0, 90),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
