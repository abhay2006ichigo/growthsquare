# 🛰️ Opportunity Radar

> An intelligent, live web-powered radar that helps Indian college students discover **currently open** internships, hackathons, competitions, scholarships, fellowships, and open-source programs that match their profile.

Built end-to-end with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, the **TinyFish Live Web Search & Fetch APIs**, and the official **Google Gen AI SDK (`@google/genai`)**.

---

## ⚡ Key Highlights

- **🎯 Tailored for Indian College Campuses**: Understands Indian degrees (B.Tech, BCA, MCA, B.Sc, MBA), branch specializations, graduation batches (2025–2029), and Indian opportunity hubs (Unstop, Devfolio, Internshala, GSoC, Buddy4Study).
- **🌐 Real-Time Live Web Discovery**: Uses **TinyFish Search API** geo-targeted to India (`location: "IN"`, `language: "en"`, `after_date: "2026-01-01"`) and **TinyFish Fetch API** to scrape full active page texts.
- **🤖 Powered by Google Gemini (`@google/genai`)**: Employs fast Flash models (`gemini-2.5-flash` or `gemini-2.0-flash`) in strict JSON mode to filter expired deadlines, extract stipends and eligibility rules, calculate personalized **Match Scores (0–100%)**, and formulate actionable application tips.
- **🛡️ Concurrency Limiter & 429 Guard**: Built-in queue limiter restricting parallel TinyFish calls to a maximum of 4, with automatic 3-second backoff retry on HTTP 429 rate limit errors.
- **🔒 Secure Architecture**: All TinyFish and Gemini API requests run exclusively inside server-side API routes (`/api/search`). API keys are never exposed to the client browser.
- **✨ Dual-Mode Experience**: Out of the box, provides a rich benchmark feed with live profile matching. Once `TINYFISH_API_KEY` and `GEMINI_API_KEY` are supplied in `.env.local`, switches seamlessly to live internet crawling.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    User["Student in India\n(Degree, Year, Skills)"] --> Frontend["Next.js App Router (Client UI)\nInteractive Radar & Profile Bar"]
    Frontend -->|"POST /api/search"| ServerAPI["Server-Side API Route\n(/api/search)"]
    
    subgraph "External Integrations"
        ServerAPI -->|"Max 4 Concurrent (Limiter)"| TinySearch["TinyFish Search API\nGET api.search.tinyfish.ai\n(location: IN, 15s timeout)"]
        TinySearch -->|"Top Active URLs"| TinyFetch["TinyFish Fetch API\nPOST api.fetch.tinyfish.ai\n(Max 10 URLs/chunk, 150s timeout)"]
        TinyFetch -->|"Clean Page Text"| GeminiAI["Google Gemini Flash\n(@google/genai SDK)\nresponseMimeType: application/json"]
    end
    
    GeminiAI -->|"Scored & Filtered Opportunities"| ServerAPI
    ServerAPI -->|"JSON Response with Match Scores"| Frontend
```

---

## 🚀 Quick Start

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/your-username/growthsquare.git
cd growthsquare
npm install
```

### 2. Configure Environment Variables

Copy the `.env.example` file to `.env.local`:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your two API keys:

```ini
# TinyFish API Key from https://agent.tinyfish.ai/api-keys
TINYFISH_API_KEY=your_tinyfish_api_key_here

# Google Gemini API Key from https://aistudio.google.com
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Default is gemini-2.5-flash
GEMINI_MODEL=gemini-2.5-flash
```

### 3. Run the Verification Test Script

Validate your setup, concurrency limiter, and API keys:

```bash
npm test
```

Or run directly with `tsx`:

```bash
npx tsx scripts/test-radar.ts
```

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to start scanning!

---

## 📡 TinyFish API Integration Details

All TinyFish calls adhere to the following specifications:

| Parameter / Feature | Specification |
| ------------------- | ------------- |
| **Auth Header** | `X-API-Key: <TINYFISH_API_KEY>` |
| **Search Endpoint** | `GET https://api.search.tinyfish.ai` |
| **Search Parameters** | `query`, `location="IN"`, `language="en"`, `after_date="2026-01-01"`, `purpose="..."` |
| **Search Timeout** | 15 seconds |
| **Fetch Endpoint** | `POST https://api.fetch.tinyfish.ai` |
| **Fetch Batching** | Chunks of max 10 URLs per request |
| **Fetch Timeout** | 150 seconds |
| **Concurrency Guard** | Max 4 simultaneous parallel requests via `ConcurrencyLimiter` |
| **Rate Limit Retry** | On HTTP 429, logs warning and retries once after 3 seconds |
| **First Call Logging** | Logs the raw JSON response of the initial search call to terminal |

---

## 🧠 Google Gemini Integration Details

- **SDK**: Official `@google/genai`
- **Output Format**: Enforced JSON schema via `responseMimeType: "application/json"`
- **Evaluation Criteria**:
  1. **Liveness Verification**: Discards closed postings or pre-2026 expired dates.
  2. **Indian Eligibility Rules**: Verifies college year, batch, and engineering/degree prerequisites.
  3. **Match Score Calculation (0–100%)**: Evaluates student skills, branch, target mode, and interests.
  4. **Actionable Application Tips**: Tailors tips for coding rounds, resume tweaks, and submission best practices.

---

## 🗂️ Project Structure

```
growthsquare/
├── scripts/
│   └── test-radar.ts           # End-to-end pipeline test script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/         # System status and key check endpoint
│   │   │   └── search/         # Live TinyFish & Gemini pipeline route
│   │   ├── globals.css         # Radar animations, glassmorphism, theme
│   │   ├── layout.tsx          # Root layout and metadata
│   │   └── page.tsx            # Main Opportunity Radar interactive UI
│   └── lib/
│       ├── gemini.ts           # Google Gen AI evaluation client
│       ├── limiter.ts          # Async concurrency limiter (max 4 parallel)
│       ├── mockData.ts         # High-fidelity Indian student curated benchmark data
│       ├── tinyfish.ts         # TinyFish Search & Fetch client with retry
│       └── types.ts            # TypeScript interfaces
├── .env.example                # Sample environment variables
├── .env.local                  # Local API keys (gitignored)
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🎓 Target Opportunity Categories in India

- **💼 Internships**: Summer 2026 tech internships, product analyst roles, and research fellowships across Bengaluru, Gurgaon, Hyderabad, Pune, and remote.
- **⚡ Hackathons**: Flagship events on Devfolio, Unstop, MLH, and Smart India Hackathon (SIH).
- **🏆 Competitions**: National challenges like Flipkart GRiD, Tata Imagination Challenge, Google Girl Hackathon, and ICPC India.
- **🎓 Scholarships**: Reliance Foundation, NSP Portal, Tata Trusts, and Buddy4Study corporate scholarship programs.
- **🤝 Fellowships**: Teach For India, Young India Fellowship (Ashoka), and governance fellowships.
- **🚀 Open Source**: Google Summer of Code (GSoC 2026), LFX Mentorship, Summer of Bitcoin, and Outreachy.

---

## 📄 License

MIT License. Designed with ❤️ for Indian student builders.
