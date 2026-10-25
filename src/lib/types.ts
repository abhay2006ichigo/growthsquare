export type OpportunityCategory =
  | "internship"
  | "hackathon"
  | "competition"
  | "scholarship"
  | "fellowship"
  | "open_source";

export type WorkMode = "Remote" | "Hybrid" | "In-Person" | "All India";

export interface StudentProfile {
  name: string;
  degree: string;
  branch: string;
  collegeYear: string;
  gradYear: number;
  skills: string[];
  targetCategories: OpportunityCategory[];
  modePreference: "all" | "remote" | "in_person" | "hybrid";
  preferredCities: string[];
  interests: string[];
  minStipend?: number;
}

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  category: OpportunityCategory;
  url: string;
  sourceDomain: string;
  description: string;
  deadline: string;
  deadlineStatus: "open" | "closing_soon" | "rolling" | "unknown";
  daysLeft?: number;
  mode: WorkMode;
  location?: string;
  stipendOrPrize: string;
  eligibility: string[];
  eligibleYears: string[];
  requiredSkills: string[];
  matchScore: number; // 0 to 100
  matchReason: string;
  applicationTips: string[];
  verifiedLive: boolean;
  dateFound?: string;
}

export interface SearchFilters {
  category?: OpportunityCategory | "all";
  mode?: string;
  minScore?: number;
  searchQuery?: string;
  sortBy?: "matchScore" | "deadline" | "stipend";
}

export interface RadarSearchResponse {
  success: boolean;
  isLive: boolean;
  query: string;
  stats: {
    totalFound: number;
    liveFetched: number;
    evaluatedWithAI: number;
    durationMs: number;
  };
  logs: string[];
  opportunities: Opportunity[];
  error?: string;
}

export interface TinyFishRawResult {
  position: number;
  site_name: string;
  title: string;
  snippet: string;
  url: string;
  date?: string;
}

export interface TinyFishSearchResponse {
  query: string;
  results: TinyFishRawResult[];
  total_results: number;
  page: number;
}

export interface TinyFishFetchPage {
  url: string;
  title: string;
  text: string;
}

export interface TinyFishFetchResponse {
  results?: TinyFishFetchPage[];
  pages?: TinyFishFetchPage[];
  errors?: Array<{ url: string; error: string }>;
}
