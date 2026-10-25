import { tinyFishLimiter } from "./limiter";
import type {
  TinyFishSearchResponse,
  TinyFishFetchResponse,
  TinyFishFetchPage,
} from "./types";

let firstSearchLogged = false;

export interface TinyFishSearchParams {
  query: string;
  location?: string; // default "IN"
  language?: string; // default "en"
  after_date?: string; // YYYY-MM-DD
  include_domains?: string[];
  exclude_domains?: string[];
  purpose?: string;
  page?: number;
}

const TINYFISH_SEARCH_ENDPOINT = "https://api.search.tinyfish.ai";
const TINYFISH_FETCH_ENDPOINT = "https://api.fetch.tinyfish.ai";

/**
 * Executes an HTTP fetch with a 429 retry after 3 seconds.
 */
async function fetchWith429Retry(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const execute = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      return res;
    } finally {
      clearTimeout(timer);
    }
  };

  let response: Response | undefined;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      response = await execute();
      if (response.status === 429) {
        console.warn("[TinyFish] Received HTTP 429. Retrying after 3 seconds...");
        await new Promise((resolve) => setTimeout(resolve, 3000));
        response = await execute();
      }
      return response;
    } catch (err: unknown) {
      if (attempt < 2) {
        console.warn(`[TinyFish] Attempt ${attempt} failed with: ${err instanceof Error ? err.message : String(err)}. Retrying...`);
        await new Promise((resolve) => setTimeout(resolve, 1500));
      } else {
        if (err instanceof Error && err.name === "AbortError") {
          throw new Error(`TinyFish request timed out after ${timeoutMs / 1000}s`);
        }
        throw err;
      }
    }
  }

  if (!response) {
    throw new Error("TinyFish request failed with no response.");
  }
  return response;
}

/**
 * TinyFish Search API
 * Endpoint: GET https://api.search.tinyfish.ai
 */
export async function searchTinyFish(
  params: TinyFishSearchParams,
  apiKey?: string
): Promise<TinyFishSearchResponse> {
  const key = apiKey || process.env.TINYFISH_API_KEY;
  if (!key) {
    throw new Error("TINYFISH_API_KEY is not configured.");
  }

  const searchUrl = new URL(TINYFISH_SEARCH_ENDPOINT);
  searchUrl.searchParams.set("query", params.query);
  searchUrl.searchParams.set("location", params.location || "IN");
  searchUrl.searchParams.set("language", params.language || "en");

  if (params.after_date) {
    searchUrl.searchParams.set("after_date", params.after_date);
  }

  if (params.purpose) {
    searchUrl.searchParams.set("purpose", params.purpose);
  }

  if (params.include_domains && params.include_domains.length > 0) {
    searchUrl.searchParams.set(
      "include_domains",
      params.include_domains.join(",")
    );
  }

  if (params.exclude_domains && params.exclude_domains.length > 0) {
    searchUrl.searchParams.set(
      "exclude_domains",
      params.exclude_domains.join(",")
    );
  }

  if (params.page !== undefined) {
    searchUrl.searchParams.set("page", params.page.toString());
  }

  return tinyFishLimiter.run(async () => {
    const res = await fetchWith429Retry(
      searchUrl.toString(),
      {
        method: "GET",
        headers: {
          "X-API-Key": key,
          Accept: "application/json",
        },
      },
      15000 // 15s timeout
    );

    if (!res.ok) {
      const errorText = await res.text().catch(() => "Unknown error");
      throw new Error(
        `TinyFish Search failed with status ${res.status}: ${errorText}`
      );
    }

    const data = (await res.json()) as TinyFishSearchResponse;

    // Log the raw response of the first call as specifically required
    if (!firstSearchLogged) {
      console.log(
        "[TinyFish Search] First call raw response:\n",
        JSON.stringify(data, null, 2)
      );
      firstSearchLogged = true;
    }

    return data;
  });
}

/**
 * TinyFish Fetch API
 * Endpoint: POST https://api.fetch.tinyfish.ai
 * Max 10 URLs per request.
 * Returns clean page text per URL. Skips URLs reported in errors array.
 */
export async function fetchTinyFishUrls(
  urls: string[],
  apiKey?: string
): Promise<TinyFishFetchPage[]> {
  const key = apiKey || process.env.TINYFISH_API_KEY;
  if (!key) {
    throw new Error("TINYFISH_API_KEY is not configured.");
  }

  const validUrls = Array.from(new Set(urls.filter((u) => Boolean(u && u.startsWith("http")))));
  if (validUrls.length === 0) return [];

  // Batch URLs into chunks of 10
  const chunks: string[][] = [];
  for (let i = 0; i < validUrls.length; i += 10) {
    chunks.push(validUrls.slice(i, i + 10));
  }

  const allPages: TinyFishFetchPage[] = [];

  for (const chunk of chunks) {
    try {
      const chunkResult = await tinyFishLimiter.run(async () => {
        const res = await fetchWith429Retry(
          TINYFISH_FETCH_ENDPOINT,
          {
            method: "POST",
            headers: {
              "X-API-Key": key,
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({ urls: chunk }),
          },
          150000 // 150s timeout
        );

        if (!res.ok) {
          console.warn(
            `[TinyFish Fetch] Chunk failed with status ${res.status}`
          );
          return [];
        }

        const data = (await res.json()) as TinyFishFetchResponse;

        // Results can be under `results` or `pages` array
        const pages: TinyFishFetchPage[] = data.results || data.pages || [];

        // Log any failed URLs, but never crash
        if (data.errors && data.errors.length > 0) {
          console.warn(
            `[TinyFish Fetch] Skipped ${data.errors.length} failed URLs:`,
            data.errors.map((e) => `${e.url}: ${e.error}`)
          );
        }

        return pages;
      });

      allPages.push(...chunkResult);
    } catch (err: unknown) {
      console.warn("[TinyFish Fetch] Error fetching chunk, skipping:", err);
    }
  }

  return allPages;
}
