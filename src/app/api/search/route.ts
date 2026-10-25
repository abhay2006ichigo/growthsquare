import { NextResponse } from "next/server";
import { searchTinyFish, fetchTinyFishUrls } from "@/lib/tinyfish";
import { evaluateOpportunitiesWithGemini } from "@/lib/gemini";
import { MOCK_OPPORTUNITIES, DEFAULT_STUDENT_PROFILE } from "@/lib/mockData";
import type { StudentProfile, Opportunity, RadarSearchResponse } from "@/lib/types";

// Target high-signal opportunity domains in India
const TARGET_DOMAINS = [
  "unstop.com",
  "devfolio.co",
  "internshala.com",
  "hackerearth.com",
  "buddy4study.com",
  "summerofcode.withgoogle.com",
  "cuvette.tech",
  "wellfound.com",
  "careers.microsoft.com",
  "careers.google.com",
];

export async function POST(req: Request) {
  const startTime = Date.now();
  const logs: string[] = [];

  try {
    const body = await req.json().catch(() => ({}));
    const profile: StudentProfile = body.profile || DEFAULT_STUDENT_PROFILE;
    const customQuery: string = (body.query || "").trim();
    const clientTinyFishKey = body.tinyfishApiKey?.trim();
    const clientGeminiKey = body.geminiApiKey?.trim();

    const tinyfishKey = clientTinyFishKey || process.env.TINYFISH_API_KEY;
    const geminiKey = clientGeminiKey || process.env.GEMINI_API_KEY;
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";

    logs.push("Initializing Opportunity Radar scan...");

    // Check if live API keys are provided
    const hasKeys = Boolean(tinyfishKey && geminiKey);

    if (!hasKeys) {
      logs.push(
        "Notice: Live API keys (TINYFISH_API_KEY / GEMINI_API_KEY) not detected in environment or request."
      );
      logs.push("Delivering curated benchmark radar feed with live matching calculation.");

      // Calculate real-time match scores against current student profile
      const scoredMockOpportunities = MOCK_OPPORTUNITIES.map((opp) => {
        let score = 70;

        // Category match
        if (profile.targetCategories.includes(opp.category)) {
          score += 10;
        }

        // Skills match
        const matchingSkills = opp.requiredSkills.filter((s) =>
          profile.skills.some((ps) =>
            s.toLowerCase().includes(ps.toLowerCase()) || ps.toLowerCase().includes(s.toLowerCase())
          )
        );
        score += Math.min(15, matchingSkills.length * 5);

        // Year match
        if (opp.eligibleYears.some((y) => y.includes(profile.collegeYear) || profile.collegeYear.includes(y))) {
          score += 5;
        }

        return {
          ...opp,
          matchScore: Math.min(99, score),
        };
      }).sort((a, b) => b.matchScore - a.matchScore);

      const response: RadarSearchResponse = {
        success: true,
        isLive: false,
        query: customQuery || "Benchmark Indian Student Opportunities (Summer 2026)",
        stats: {
          totalFound: scoredMockOpportunities.length,
          liveFetched: 0,
          evaluatedWithAI: scoredMockOpportunities.length,
          durationMs: Date.now() - startTime,
        },
        logs,
        opportunities: scoredMockOpportunities,
      };

      return NextResponse.json(response);
    }

    // Step 1: Formulate search query
    let query = customQuery;
    if (!query) {
      const categoryTerms = profile.targetCategories.join(" OR ");
      const skillTerms = profile.skills.slice(0, 3).join(" ");
      query = `open 2026 ${categoryTerms} ${profile.degree} ${profile.branch} ${skillTerms} India`;
    }

    logs.push(`Formulated search query: "${query}"`);
    logs.push("Querying TinyFish live search index (location: IN, language: en)...");

    // Current year lower date cutoff (e.g. 2026-01-01)
    const afterDate = "2026-01-01";

    const searchResult = await searchTinyFish(
      {
        query,
        location: "IN",
        language: "en",
        after_date: afterDate,
        purpose:
          "Find currently active and open internships, hackathons, competitions, scholarships, and open source opportunities for Indian college students.",
      },
      tinyfishKey
    );

    const rawResults = searchResult.results || [];
    logs.push(`TinyFish Search found ${rawResults.length} live search matches.`);

    if (rawResults.length === 0) {
      logs.push("No immediate live search results returned. Fallback to broad query...");
      const fallbackSearch = await searchTinyFish(
        {
          query: `currently open internships hackathons scholarships students India 2026`,
          location: "IN",
          language: "en",
        },
        tinyfishKey
      );
      rawResults.push(...(fallbackSearch.results || []));
    }

    // Step 2: Fetch detailed text for the top candidates (up to 8 URLs)
    const topUrls = rawResults
      .slice(0, 8)
      .map((r) => r.url)
      .filter((url) => Boolean(url && url.startsWith("http")));

    logs.push(`Fetching full page content for top ${topUrls.length} opportunities via TinyFish Fetch API...`);

    const fetchedPages = await fetchTinyFishUrls(topUrls, tinyfishKey);
    logs.push(`Successfully fetched content for ${fetchedPages.length} active pages.`);

    // Step 3: Evaluate with Gemini (@google/genai)
    logs.push(`Dispatching payload to Google Gemini (${geminiModel}) for opportunity verification & scoring...`);

    const evaluated = await evaluateOpportunitiesWithGemini(
      profile,
      rawResults,
      fetchedPages,
      geminiKey,
      geminiModel
    );

    logs.push(`Gemini identified ${evaluated.length} active opportunities matching your profile.`);

    const response: RadarSearchResponse = {
      success: true,
      isLive: true,
      query,
      stats: {
        totalFound: rawResults.length,
        liveFetched: fetchedPages.length,
        evaluatedWithAI: evaluated.length,
        durationMs: Date.now() - startTime,
      },
      logs,
      opportunities: evaluated,
    };

    return NextResponse.json(response);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal radar pipeline error";
    console.error("[Opportunity Radar API] Search error:", error);

    return NextResponse.json(
      {
        success: false,
        isLive: false,
        query: "",
        stats: {
          totalFound: 0,
          liveFetched: 0,
          evaluatedWithAI: 0,
          durationMs: Date.now() - startTime,
        },
        logs: [...logs, `Error: ${message}`],
        opportunities: MOCK_OPPORTUNITIES,
        error: message,
      },
      { status: 500 }
    );
  }
}
