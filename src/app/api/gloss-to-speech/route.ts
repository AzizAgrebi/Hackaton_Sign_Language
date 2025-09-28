// app/api/gloss-to-speech/route.ts
import { NextRequest, NextResponse } from "next/server";

/**
 * This route:
 * 1) Accepts JSON { gloss: "HELLO I YOU" }   // three tokens, space-separated
 * 2) Uses a precise rewriter prompt to produce ONE fluent sentence
 * 3) Calls OpenAI TTS (mp3) and returns { text, audio_base64 }
 *
 * ENV required:
 *   - OPENAI_API_KEY
 */
const OPENAI_API = "https://api.openai.com/v1";

const REWRITER_SYSTEM = `
You are a precise English rewriter.
Input is an ASL-style GLOSS phrase of up to three tokens (e.g., "I WANT WATER").
TASK:
- Rewrite it as ONE fluent, natural English sentence, preserving meaning exactly.
- Fix tense/aspect, add missing function words, correct prepositions.
- Keep named entities and numbers as given.
- Return ONLY the improved sentence, nothing else.
`.trim();

export async function POST(req: NextRequest) {
  try {
    const { gloss } = await req.json();
    if (typeof gloss !== "string" || !gloss.trim()) {
      return NextResponse.json({ error: "Missing gloss" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
    }

    // 1) Rewrite GLOSS -> English sentence
    const chatRes = await fetch(`${OPENAI_API}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // small, fast, good enough for rewriting
        messages: [
          { role: "system", content: REWRITER_SYSTEM },
          { role: "user", content: gloss },
        ],
        temperature: 0.2,
      }),
    });

    if (!chatRes.ok) {
      const t = await chatRes.text();
      return NextResponse.json({ error: `LLM error: ${t}` }, { status: 500 });
    }
    const chatJson = await chatRes.json();
    const text: string =
      chatJson?.choices?.[0]?.message?.content?.trim?.() ?? "";

    if (!text) {
      return NextResponse.json({ error: "Empty rewrite" }, { status: 500 });
    }

    // 2) Text-to-Speech -> mp3 (base64)
    const ttsRes = await fetch(`${OPENAI_API}/audio/speech`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "tts-1",
        input: text,
        voice: "alloy", // pick any available voice
        format: "mp3",
      }),
    });

    if (!ttsRes.ok) {
      const t = await ttsRes.text();
      return NextResponse.json({ error: `TTS error: ${t}` }, { status: 500 });
    }

    const arrayBuffer = await ttsRes.arrayBuffer();
    const b64 = Buffer.from(arrayBuffer).toString("base64");

    return NextResponse.json({
      text,
      audio_base64: b64,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
