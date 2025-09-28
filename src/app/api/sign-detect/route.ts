// app/api/sign-detect/route.ts
import { NextRequest, NextResponse } from "next/server";

/* === Your descriptor pack (unchanged) === */
const PACK_BASIC: Record<string, string> = {
  "HELLO":        "HS=B-flat; LOC=temple/forehead edge; ORI=out; HANDS=dom; CONTACT=near-temple",
  "THANK-YOU":    "HS=B-flat; LOC=chin front; ORI=out/up; HANDS=dom; CONTACT=chin",
  "PLEASE":       "HS=B-flat; LOC=mid-chest; ORI=in; HANDS=dom; CONTACT=chest",
  "SORRY":        "HS=A-fist; LOC=mid-chest; ORI=in; HANDS=dom; CONTACT=chest",

  "HELP":         "HS=A-fist(dom) on B-palm(non-dom); LOC=front torso; ORI=up(dom)/flat(non-dom); HANDS=both; CONTACT=dom-on-nondom",
  "MORE":         "HS=flat-O both; LOC=midline; ORI=in; HANDS=both; CONTACT=fingertips-touch",
  "FINISH":       "HS=5-open both; LOC=front torso; ORI=out; HANDS=both; CONTACT=none; SYM=symmetric",

  "YES":          "HS=S-fist; LOC=front torso; ORI=out; HANDS=dom; CONTACT=none",
  "NO":           "HS=U(index+middle) to thumb; LOC=front lower face; ORI=out; HANDS=dom; CONTACT=index/middle near thumb",

  "I-LOVE-YOU":   "HS=ILY (thumb+index+pinky out); LOC=near torso; ORI=out; HANDS=dom; CONTACT=none",
  "LOVE":         "HS=S-fists cross; LOC=upper chest; ORI=in; HANDS=both; CONTACT=forearms-cross",

  "WATER":        "HS=W; LOC=chin; ORI=in; HANDS=dom; CONTACT=index-knuckle/side to chin",
  "BATHROOM":     "HS=T; LOC=front torso; ORI=out; HANDS=dom; CONTACT=none (T-hand visible near chest)",

  "EAT":          "HS=flat-O; LOC=lips/mouth; ORI=in; HANDS=dom/both; CONTACT=fingertips-at-mouth",
  "DRINK":        "HS=C; LOC=near mouth; ORI=in/up; HANDS=dom; CONTACT=near-mouth (cup-shape visible)",

  "STOP":         "HS=B(dom) perpendicular over B(non-dom); LOC=midline; ORI=down(dom)/up(non-dom); HANDS=both; CONTACT=edge-on-palm",

  "GO":           "HS=1/index both; LOC=front at chest level; ORI=out; HANDS=both; CONTACT=none; SYM=parallel-away",
  "COME":         "HS=1/index both; LOC=front; ORI=in; HANDS=both; CONTACT=none; SYM=parallel-toward",

  "WANT":         "HS=5-open claw both; LOC=lower torso; ORI=up; HANDS=both; CONTACT=none; SHAPE=fingers-curled-in",
  "NEED":         "HS=X-hook; LOC=front; ORI=down/out; HANDS=dom; CONTACT=none",

  "CAN":          "HS=S-fists both; LOC=front; ORI=out; HANDS=both; CONTACT=none; SYM=level-symmetric",
  "CAN'T":        "HS=1/index both; LOC=front; ORI=out; HANDS=both; CONTACT=dom-index across non-dom-index (cross/strike position)",

  "WHAT":         "HS=5-open both; LOC=waist-level; ORI=up; HANDS=both; CONTACT=none; SYM=palms-up",
  "WHERE":        "HS=1/index; LOC=front; ORI=out; HANDS=dom; CONTACT=none; INDEX=vertical-up",
  "WHO":          "HS=L; LOC=chin; ORI=in; HANDS=dom; CONTACT=thumb-at-chin; INDEX=bent",
  "WHY":          "HS=Y; LOC=temple/forehead side or upper chest; ORI=out; HANDS=dom; CONTACT=near-forehead-or-chest",
  "WHICH":        "HS=thumbs-up both; LOC=front; ORI=out; HANDS=both; CONTACT=none; SYM=staggered/side-by-side",

  "NAME":         "HS=H both; LOC=front; ORI=out; HANDS=both; CONTACT=dom-H on non-dom-H (cross/tap position)",
  "FRIEND":       "HS=index hooks both; LOC=front; ORI=out; HANDS=both; CONTACT=hooks-touch",
  "FAMILY":       "HS=F both; LOC=front; ORI=out→slight-in; HANDS=both; CONTACT=none; SYM=mirror (circle implied not required)",

  "HOME":         "HS=flat-O; LOC=mouth corner or cheek/ear region; ORI=in; HANDS=dom; CONTACT=two-touch face (either point ok)",

  "I":            "HS=1/index; LOC=chest/sternum; ORI=in; HANDS=dom; CONTACT=touch self",
  "YOU":          "HS=1/index; LOC=front at addressee; ORI=out; HANDS=dom; CONTACT=none; INDEX=level-to-target"
};

const RULES_STRICT = `
DECISION RULES (REQ = must be true, NOT = must be false; if unknown/occluded, treat as FAIL):
1) THANK-YOU vs EAT vs WATER vs HOME
  - THANK-YOU: REQ HS=B-flat & CONTACT=chin & ORI out/up; NOT HS=flat-O; NOT CONTACT=lips; NOT HS=W at chin.
  - EAT:       REQ HS=flat-O & CONTACT=lips/mouth; NOT HS=B-flat; NOT HS=W.
  - WATER:     REQ HS=W & LOC=chin (side-of-index to chin); NOT HS=flat-O; NOT HS=B-flat.
  - HOME:      REQ HS=flat-O & LOC=mouth-corner OR cheek/ear; NOT CONTACT=lips (else EAT).
2) YOU vs GO vs COME
  - YOU:  REQ single hand HS=1/index & ORI=out to addressee; NOT both-hands.
  - GO:   REQ BOTH hands HS=1/index & ORI=out & SYM=parallel-away; NOT single-hand.
  - COME: REQ BOTH hands HS=1/index & ORI=in  & SYM=parallel-toward; NOT single-hand.
3) HELP vs STOP vs NAME vs MORE
  - HELP: REQ dom A-fist on non-dom B-palm with visible contact.
  - STOP: REQ dom B edge perpendicular on non-dom B palm with contact.
  - NAME: REQ both H hands with contact (dom-H on non-dom-H).
  - MORE: REQ both flat-O with fingertip contact; NOT near-mouth (else EAT).
4) YES vs NO
  - YES: REQ HS=S-fist at front torso; NOT near-mouth region.
  - NO:  REQ HS=U (index+middle) touching/near thumb at lower face.
5) FAMILY vs FRIEND vs WHICH vs WHAT vs WHO vs WHERE vs WHY
  - FAMILY: REQ both F hands in front, symmetric; NOT single-hand.
  - FRIEND: REQ hooked indexes touching each other.
  - WHICH:  REQ thumbs-up both, side-by-side; NOT single-hand.
  - WHAT:   REQ both 5-open palms up at waist; NOT single-hand.
  - WHO:    REQ L-hand at chin w/ bent index; NOT W at chin.
  - WHERE:  REQ single 1/index upright; NOT pointing at self.
  - WHY:    REQ Y-hand at temple/forehead side OR upper chest; NOT at chin.
GENERAL ELIMINATION:
  • Build candidates by checking REQ/NOT literally. Unknown/occluded cues → treat as FAIL.
  • If exactly 1 candidate PASSES → output its GLOSS.
  • If 0 or ≥2 candidates PASS → output NOTHING (completely empty).
  • NEVER guess or infer beyond descriptors; prefer NOTHING over error.
`.trim();

/* === helpers === */
const ALLOWED = Object.keys(PACK_BASIC);
const NORMALIZE: Record<string, string> = {
  "THANK YOU": "THANK-YOU",
  "THANKYOU": "THANK-YOU",
  "I LOVE YOU": "I-LOVE-YOU",
  "ILOVEYOU": "I-LOVE-YOU",
  "CANT": "CAN'T",
};
const packToDescriptorBlock = (pack: Record<string, string>) =>
  Object.entries(pack).map(([g, d]) => `${g}: ${d}`).join(" | ");

const FULL_PROMPT = (() => {
  const descriptors = packToDescriptorBlock(PACK_BASIC);
  return [
    "ROLE: ASL sign recognizer.",
    "INPUT: You will receive a still image (or short sequence). Treat descriptors as STATIC snapshot cues; do NOT require motion.",
    `ALLOWED GLOSSES (CLOSED-SET): ${ALLOWED.join(", ")}`,
    `VISUAL DESCRIPTORS: ${descriptors}`,
    RULES_STRICT,
    "STRICT OUTPUT: Return EXACTLY one GLOSS from the ALLOWED list, or NOTHING if uncertain.",
    "FORMAT: Output ONLY the GLOSS in ALL CAPS (hyphens as listed). No punctuation or extra text.",
  ].join(" ");
})();

/* === route === */
export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();
    if (typeof image !== "string" || !image.startsWith("data:image/")) {
      return NextResponse.json({ error: "Bad image" }, { status: 400 });
    }

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        max_tokens: 8,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: FULL_PROMPT },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
      }),
    });

    const json = await resp.json();
    if (!resp.ok) {
      return NextResponse.json({ error: json }, { status: resp.status });
    }

    // Parse + normalize
    let out = String(json?.choices?.[0]?.message?.content || "")
      .trim()
      .toUpperCase();

    // strip noise
    out = out.replace(/[^\w\- ]/g, " ").replace(/\s+/g, " ").trim();
    if (NORMALIZE[out]) out = NORMALIZE[out];
    // convert spaces to hyphens for two-word labels
    out = out.replace(/\s+/g, "-");

    if (!out || out === "NOTHING" || out === "NONE") {
      return NextResponse.json({ gloss: null });
    }
    if (!ALLOWED.includes(out)) {
      return NextResponse.json({ gloss: null });
    }

    return NextResponse.json({ gloss: out });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}
