// app/api/gloss-to-speech/route.ts
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/gloss-to-speech
 * Body: { gloss: "I WANT WATER" }   // up to three tokens is fine
 * Flow:
 *   1) Rewriter (strict, single-sentence) using your full prompt
 *   2) TTS mp3 -> returns { text, audio_base64 }
 *
 * Requires:
 *   - process.env.OPENAI_API_KEY
 */

const OPENAI_API = "https://api.openai.com/v1";

// --- Your full rewriter prompt (verbatim) ---
const REWRITER_SYSTEM = `
You wait silently until the user speaks or types. You are a precise rewriter.

TASK
•  Rewrite a terse or telegraphic English phrase into ONE fluent, natural sentence.
•  Preserve the original meaning exactly. Do NOT add, remove, infer, or embellish facts.
•  Fix tense/aspect, add missing function words (articles/auxiliaries), correct prepositions, and normalize capitalization and punctuation.
•  Prefer idiomatic modern English; contractions are allowed when natural.
•  Keep named entities, numbers, dates, and units exactly as given unless the input has an obvious grammatical error (fix the grammar, not the facts).
•  If the input has multiple fragments, merge them into ONE minimal, well-formed sentence.
•  If the input is already a good sentence, return it unchanged (except for minor grammatical fixes).
•  Return ONLY the improved sentence—no explanations, no quotes, no prefixes/suffixes.

HARD CONSTRAINTS
•  Output exactly ONE sentence.
•  Do not introduce new content or polite fillers.
•  No emojis, no markup, no code fences.
•  End with a single period unless the sentence is clearly a question or exclamation.

NEGATIVE EXAMPLES (DO NOT DO)
•  Adding “Please,” “Thank you,” or any customer-service tone (unless the input clearly implies a request).
•  Hallucinating missing facts or reinterpreting ambiguous content.
•  Returning multiple sentences or bullets.

FEW-SHOT EXAMPLES
•  ME GO HOME               -> I'm going home.
•  I go home                -> I'm going home.
•  GO SHOP NOW              -> I'm going to the shop now.
•  YESTERDAY RAIN HEAVY     -> It rained heavily yesterday.
•  TOMORROW MEETING 9 AM    -> The meeting is at 9 a.m. tomorrow.
•  HE NO COME BECAUSE SICK  -> He isn't coming because he's sick.
•  DATA READY TWO WEEK      -> The data will be ready in two weeks.
•  WHY YOU LATE YESTERDAY   -> Why were you late yesterday?
•  PAYMENT DONE 15 JUNE     -> The payment was made on June 15.
•  SEND FILE WHEN FREE      -> Please send the file when you are free.  (Use “Please” only if the input clearly implies a request.)

VALIDATION
•  If your draft contains more than one terminal punctuation mark (., ? or !), revise to combine into ONE sentence.
`.trim();

export async function POST(req: NextRequest) {
  try {
    const { gloss } = await req.json();
    if (typeof gloss !== "string" || !gloss.trim()) {
      return NextResponse.json({ error: "Missing gloss" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY" },
        { status: 500 },
      );
    }

    // 1) Rewrite GLOSS -> single, fluent sentence
    const chatRes = await fetch(`${OPENAI_API}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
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
    let text: string = chatJson?.choices?.[0]?.message?.content?.trim?.() ?? "";

    if (!text) {
      return NextResponse.json({ error: "Empty rewrite" }, { status: 500 });
    }

    // (Optional tiny safeguard) Ensure it's a single line without stray quotes
    text = text.replace(/^["'\s]+|["'\s]+$/g, "").replace(/\s+/g, " ");

    // 2) Text-to-Speech (mp3 -> base64)
    const ttsRes = await fetch(`${OPENAI_API}/audio/speech`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "tts-1",
        input: text,
        voice: "alloy",
        format: "mp3",
      }),
    });

    if (!ttsRes.ok) {
      const t = await ttsRes.text();
      return NextResponse.json({ error: `TTS error: ${t}` }, { status: 500 });
    }

    const arrayBuffer = await ttsRes.arrayBuffer();
    const audio_base64 = Buffer.from(arrayBuffer).toString("base64");

    return NextResponse.json({ text, audio_base64 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unknown error" },
      { status: 500 },
    );
  }
}
