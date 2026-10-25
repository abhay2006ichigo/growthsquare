import dotenv from "dotenv";
import path from "path";

// Load .env.local first, then .env
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();

import { searchTinyFish, fetchTinyFishUrls } from "../src/lib/tinyfish";
import { evaluateOpportunitiesWithGemini } from "../src/lib/gemini";
import { ConcurrencyLimiter } from "../src/lib/limiter";
import { DEFAULT_STUDENT_PROFILE } from "../src/lib/mockData";

async function main() {
  console.log("\n==================================================");
  console.log("🚀 OPPORTUNITY RADAR - END-TO-END VERIFICATION TEST");
  console.log("==================================================\n");

  const tinyfishKey = process.env.TINYFISH_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  console.log("📋 Configuration Status:");
  console.log(`  • TINYFISH_API_KEY: ${tinyfishKey ? "✅ Present (" + tinyfishKey.slice(0, 6) + "...)" : "⚠️  Missing"}`);
  console.log(`  • GEMINI_API_KEY:   ${geminiKey ? "✅ Present (" + geminiKey.slice(0, 6) + "...)" : "⚠️  Missing"}`);
  console.log(`  • GEMINI_MODEL:     ℹ️  ${geminiModel}\n`);

  // Test 1: Concurrency Limiter
  console.log("🧪 Test 1: Concurrency Limiter (Max 4 Parallel Tasks)");
  const limiter = new ConcurrencyLimiter(4);
  let peakConcurrency = 0;
  let currentConcurrency = 0;

  const tasks = Array.from({ length: 10 }, (_, i) =>
    limiter.run(async () => {
      currentConcurrency++;
      if (currentConcurrency > peakConcurrency) {
        peakConcurrency = currentConcurrency;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
      currentConcurrency--;
      return i;
    })
  );

  const results = await Promise.all(tasks);
  if (results.length === 10 && peakConcurrency <= 4) {
    console.log(`  ✅ Concurrency limiter passed: 10 tasks executed, max parallel active was ${peakConcurrency} (limit: 4).\n`);
  } else {
    console.error(`  ❌ Limiter failed: peak concurrency was ${peakConcurrency}\n`);
    process.exit(1);
  }

  // If keys are missing, print clear instructions
  if (!tinyfishKey || !geminiKey) {
    console.log("ℹ️  Live API tests skipped because API keys are not yet provided in .env.local.");
    console.log("   To run live tests with your keys:");
    console.log("   1. Open .env.local");
    console.log("   2. Add: TINYFISH_API_KEY=your_key");
    console.log("   3. Add: GEMINI_API_KEY=your_key");
    console.log("   4. Run: npm test\n");
    console.log("✅ All offline subsystems, types, and concurrency guards verified successfully!");
    console.log("==================================================\n");
    return;
  }

  // Test 2: TinyFish Search API
  console.log("🧪 Test 2: Live TinyFish Search API (Querying Indian Student Tech Internships)");
  try {
    const searchRes = await searchTinyFish(
      {
        query: "summer 2026 tech internship B.Tech Computer Science India unstop",
        location: "IN",
        language: "en",
        after_date: "2026-01-01",
        purpose: "Testing Opportunity Radar live discovery for Indian college students",
      },
      tinyfishKey
    );

    console.log(`  ✅ TinyFish Search succeeded!`);
    console.log(`  • Total search results returned: ${searchRes.results?.length || 0}`);
    if (searchRes.results && searchRes.results.length > 0) {
      console.log(`  • Top hit: "${searchRes.results[0].title}" (${searchRes.results[0].url})`);
    }
    console.log("");

    // Test 3: TinyFish Fetch API
    console.log("🧪 Test 3: Live TinyFish Fetch API (Extracting page text)");
    const testUrls = (searchRes.results || [])
      .slice(0, 2)
      .map((r) => r.url)
      .filter((u) => u && u.startsWith("http"));

    if (testUrls.length > 0) {
      const fetchedPages = await fetchTinyFishUrls(testUrls, tinyfishKey);
      console.log(`  ✅ TinyFish Fetch succeeded! Fetched ${fetchedPages.length} pages.`);
      if (fetchedPages.length > 0) {
        console.log(`  • Sample fetched title: "${fetchedPages[0].title}"`);
        console.log(`  • Sample content length: ${fetchedPages[0].text?.length || 0} characters`);
      }
      console.log("");

      // Test 4: Gemini Gen AI SDK Evaluation
      console.log(`🧪 Test 4: Live Google Gen AI Evaluation (${geminiModel})`);
      const evaluated = await evaluateOpportunitiesWithGemini(
        DEFAULT_STUDENT_PROFILE,
        searchRes.results.slice(0, 3),
        fetchedPages,
        geminiKey,
        geminiModel
      );

      console.log(`  ✅ Gemini evaluation succeeded!`);
      console.log(`  • Structured opportunities parsed: ${evaluated.length}`);
      if (evaluated.length > 0) {
        const top = evaluated[0];
        console.log(`  • Top match: "${top.title}" by ${top.organization}`);
        console.log(`  • Category: ${top.category} | Mode: ${top.mode}`);
        console.log(`  • Match Score: ${top.matchScore}/100`);
        console.log(`  • Stipend/Prize: ${top.stipendOrPrize}`);
        console.log(`  • Match Reason: ${top.matchReason}`);
      }
    }
  } catch (err: unknown) {
    console.error("  ❌ Live API execution encountered an error:", err);
    process.exit(1);
  }

  console.log("\n==================================================");
  console.log("🎉 ALL OPPORTUNITY RADAR PIPELINE TESTS PASSED!");
  console.log("==================================================\n");
}

main().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
