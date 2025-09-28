"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/** Closed vocabulary */
const ALLOWED = new Set([
  "HELLO","THANK-YOU","PLEASE","SORRY",
  "HELP","MORE","FINISH","YES","NO",
  "I-LOVE-YOU","LOVE","WATER","BATHROOM",
  "EAT","DRINK","STOP","GO","COME",
  "WANT","NEED","CAN","CAN'T",
  "WHAT","WHERE","WHO","WHY","WHICH",
  "HOME","I","YOU",
]);

const TIME_WINDOW_MS = 10_000;         // capture window
const TARGET_SIGNS   = 3;              // collect up to 3 signs
const SEND_EVERY_MS  = 1000;           // throttle sends (ms)
const SNAP_W = 512;                    // snapshot width
const SNAP_Q = 0.8;                    // jpeg quality

export default function LovableApp() {
  // UI state
  const [status, setStatus] = useState<"Idle" | "Active">("Idle");
  const [signsDetectedCount, setSignsDetectedCount] = useState(0);
  const [currentDetection, setCurrentDetection] = useState("");
  const [recentDetections, setRecentDetections] = useState<string[]>([]);
  const [glosses, setGlosses] = useState<string[]>([]);
  const [spokenText, setSpokenText] = useState("");
  const [logs, setLogs] = useState<string[]>([]);

  // media + timers
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const connectedRef = useRef(false);
  const windowTimerRef = useRef<number | null>(null);
  const sendTimerRef = useRef<number | null>(null);
  const lastSendTsRef = useRef<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const vocabSize = useMemo(() => ALLOWED.size, []);

  const log = (m: string) =>
    setLogs((p) => [...p, `[${new Date().toLocaleTimeString()}] ${m}`]);

  /** Start/stop camera */
  async function startCamera() {
    if (streamRef.current) return;
    const media = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 960 }, height: { ideal: 540 } },
      audio: false,
    });
    streamRef.current = media;
    if (videoRef.current) {
      videoRef.current.srcObject = media;
      await videoRef.current.play().catch(() => {});
    }
  }
  function stopCamera() {
    streamRef.current?.getTracks()?.forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  /** Take a snapshot (data URL) from the video */
  function snapshot(): string | null {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight) return null;
    const targetH = Math.round((v.videoHeight / v.videoWidth) * SNAP_W);

    let c = canvasRef.current;
    if (!c) {
      c = document.createElement("canvas");
      canvasRef.current = c;
    }
    c.width = SNAP_W; c.height = targetH;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(v, 0, 0, SNAP_W, targetH);
    return c.toDataURL("image/jpeg", SNAP_Q);
  }

  /** Frame tick → send to your backend */
  async function tick() {
    if (!connectedRef.current) return;
    const now = Date.now();
    if (now - lastSendTsRef.current < SEND_EVERY_MS) return;
    lastSendTsRef.current = now;

    const img = snapshot();
    if (!img) return;

    try {
      const r = await fetch("/api/sign-detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: img }),
      });
      const data = await r.json();

      const g = (data?.gloss || "").toUpperCase();
      if (!g || !ALLOWED.has(g)) return;

      setCurrentDetection(g);
      setRecentDetections((p) => [g, ...p].slice(0, 10));
      setSignsDetectedCount((n) => n + 1);

      setGlosses((prev) => {
        if (prev.length >= TARGET_SIGNS) return prev;
        const next = [...prev, g];
        if (next.length === TARGET_SIGNS) {
          log("Got 3 signs — finalizing.");
          stopDetection(true, next);
        }
        return next;
      });
    } catch (e: any) {
      log(`sendFrame error: ${e?.message || e}`);
    }
  }

  /** ChatGPT rewrite + TTS (your existing route) */
  async function translateAndSpeak(finalGlosses: string[]) {
    const phrase = finalGlosses.join(" ");
    if (!phrase) { log("No valid signs to speak."); return; }
    try {
      const res = await fetch("/api/gloss-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gloss: phrase }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setSpokenText(data.text || "");
      if (data.audio_base64 && audioRef.current) {
        audioRef.current.src = `data:audio/mpeg;base64,${data.audio_base64}`;
        await audioRef.current.play().catch(() => {});
      }
      log(`Sentence: "${data.text}"`);
    } catch (e: any) {
      log(`TTS error: ${e?.message || e}`);
    }
  }

  async function startDetection() {
    if (connectedRef.current) return;
    connectedRef.current = true;
    setStatus("Active");
    setSpokenText("");
    setCurrentDetection("");
    setRecentDetections([]);
    setSignsDetectedCount(0);
    setGlosses([]);
    await startCamera();
    log("Detection started (Lovable-style UI; your backend).");

    sendTimerRef.current = window.setInterval(tick, 200); // ~5fps, throttled
    windowTimerRef.current = window.setTimeout(() => stopDetection(true), TIME_WINDOW_MS);
  }

  function stopDetection(finalize = false, forced?: string[]) {
    if (!connectedRef.current) return;
    connectedRef.current = false;
    setStatus("Idle");
    if (sendTimerRef.current) { clearInterval(sendTimerRef.current); sendTimerRef.current = null; }
    if (windowTimerRef.current) { clearTimeout(windowTimerRef.current); windowTimerRef.current = null; }
    stopCamera();
    if (finalize) translateAndSpeak(forced ?? glosses);
  }

  useEffect(() => () => stopDetection(false), []);

  return (
    <main className="min-h-screen p-6 bg-gray-50">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">ASL Sign Detector</h1>
        <p className="text-gray-600">
          Full Lovable-style frontend. Camera runs in the browser; your backend performs recognition and language.
        </p>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border bg-white p-4">
          <div className="text-gray-500 text-sm">Signs Detected</div>
          <div className="text-3xl font-semibold">{signsDetectedCount}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-gray-500 text-sm">Detection Status</div>
          <div className="text-3xl font-semibold">{status}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-gray-500 text-sm">Vocabulary Size</div>
          <div className="text-3xl font-semibold">{vocabSize}</div>
        </div>
      </section>

      {/* Controls */}
      <section className="flex items-center gap-3 mb-6">
        <button
          onClick={startDetection}
          disabled={status === "Active"}
          className="px-4 py-2 rounded-lg bg-black text-white disabled:opacity-50"
        >
          Start Detection
        </button>
        <button
          onClick={() => stopDetection(true)}
          disabled={status === "Idle"}
          className="px-4 py-2 rounded-lg border"
        >
          Stop & Finalize
        </button>
        <button
          onClick={() => stopDetection(false)}
          disabled={status === "Idle"}
          className="px-4 py-2 rounded-lg border"
        >
          Pause
        </button>
      </section>

      {/* Camera + Detections */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera Feed */}
        <div className="rounded-xl border bg-white">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="font-semibold">Camera Feed</h2>
            <span className="text-xs px-2 py-1 rounded-full border">
              {status === "Active" ? "Active" : "Inactive"}
            </span>
          </div>
          <div className="p-4">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full aspect-video rounded-lg bg-black"
            />
            {/* hidden canvas for snapshots */}
            <canvas ref={canvasRef} className="hidden" />
          </div>
        </div>

        {/* Detected Signs */}
        <div className="rounded-xl border bg-white">
          <div className="p-4 border-b">
            <h2 className="font-semibold">Detected Signs</h2>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <div className="text-sm text-gray-500 mb-1">Current Detection:</div>
              <div className="h-12 rounded-lg border flex items-center justify-center text-lg">
                {status === "Active" ? (currentDetection || "—") : "Start camera to begin detection"}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Recent Detections:</div>
              <div className="min-h-[60px] rounded-lg border p-3">
                {recentDetections.length ? recentDetections.join("  •  ") : "—"}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">Collected (≤3):</div>
              <div className="min-h-[60px] rounded-lg border p-3 font-mono">
                {glosses.length ? glosses.join("  ") : "—"}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-500 mb-1">English Sentence</div>
              <div className="min-h-[60px] rounded-lg border p-3 bg-gray-50">
                {spokenText || "—"}
              </div>
              <audio ref={audioRef} controls className="mt-2 w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* Logs */}
      <section className="mt-6 rounded-xl border bg-white">
        <div className="p-4 border-b"><h2 className="font-semibold">Logs</h2></div>
        <div className="p-4 text-sm text-gray-700 space-y-1 min-h-[120px]">
          {logs.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </section>
    </main>
  );
}
