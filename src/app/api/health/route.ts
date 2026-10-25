import { NextResponse } from "next/server";

export async function GET() {
  const tinyfishKey = process.env.TINYFISH_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  return NextResponse.json({
    status: "ok",
    tinyfishConfigured: Boolean(tinyfishKey && tinyfishKey.trim().length > 0),
    geminiConfigured: Boolean(geminiKey && geminiKey.trim().length > 0),
    model: geminiModel,
    timestamp: new Date().toISOString(),
  });
}
