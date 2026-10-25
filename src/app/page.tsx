"use client";

import React, { useState, useEffect, useMemo, useTransition } from "react";
import {
  Radar,
  Search,
  Sparkles,
  SlidersHorizontal,
  Bookmark,
  ExternalLink,
  Calendar,
  MapPin,
  IndianRupee,
  GraduationCap,
  Briefcase,
  Terminal,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  X,
  ChevronDown,
  Building2,
  CheckCircle2,
  Share2,
  Trophy,
  Code2,
  HelpCircle,
  KeyRound,
  Filter,
  Compass,
  LayoutGrid,
  CalendarDays,
  ArrowUpDown,
  Check,
  Copy,
  Layers,
  Flame,
  Clock,
  Eye,
  Scale,
} from "lucide-react";
import type {
  Opportunity,
  OpportunityCategory,
  StudentProfile,
  RadarSearchResponse,
} from "@/lib/types";
import { DEFAULT_STUDENT_PROFILE, MOCK_OPPORTUNITIES } from "@/lib/mockData";

const CATEGORIES: Array<{ id: OpportunityCategory | "all"; label: string; icon: string }> = [
  { id: "all", label: "All Opportunities", icon: "🌐" },
  { id: "internship", label: "Internships", icon: "💼" },
  { id: "hackathon", label: "Hackathons", icon: "⚡" },
  { id: "competition", label: "Competitions", icon: "🏆" },
  { id: "scholarship", label: "Scholarships", icon: "🎓" },
  { id: "fellowship", label: "Fellowships", icon: "🤝" },
  { id: "open_source", label: "Open Source", icon: "🚀" },
];

const PRESET_QUERIES = [
  {
    label: "🚀 Summer 2026 Tech Internships",
    query: "summer 2026 tech internship B.Tech Computer Science India unstop internshala",
  },
  {
    label: "🏆 High-Prize Hackathons (₹10L+)",
    query: "hackathon devfolio 2026 college students cash prize pool India",
  },
  {
    label: "🎓 Top Scholarships 2026",
    query: "scholarships 2026 Indian undergraduate engineering students buddy4study",
  },
  {
    label: "🌐 Open Source (GSoC & LFX)",
    query: "open source student programs GSoC 2026 LFX mentorship India",
  },
  {
    label: "⚡ Product Challenges (Flipkart / Amazon)",
    query: "engineering hiring competition Flipkart Amazon India college students 2026",
  },
];

const POPULAR_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "Python",
  "Machine Learning",
  "FastAPI",
  "Node.js",
  "DSA",
  "SQL",
  "DevOps",
  "UI/UX Design",
  "Solidity",
  "C++",
  "Java",
  "Go",
];

const POPULAR_BRANCHES = [
  "Computer Science & Engineering",
  "Information Technology",
  "Artificial Intelligence & Data Science",
  "Electronics & Communication (ECE)",
  "Electrical & Electronics (EEE)",
  "Mechanical Engineering",
  "Computer Applications (BCA / MCA)",
  "Business Administration (BBA / MBA)",
];

export default function OpportunityRadarApp() {
  const [, startTransition] = useTransition();

  // State
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_STUDENT_PROFILE);
  const [searchQuery, setSearchQuery] = useState("");
  const [opportunities, setOpportunities] = useState<Opportunity[]>(MOCK_OPPORTUNITIES);
  const [selectedCategory, setSelectedCategory] = useState<OpportunityCategory | "all">("all");
  const [selectedMode, setSelectedMode] = useState<string>("all");
  const [selectedMinStipend, setSelectedMinStipend] = useState<number>(0);
  const [selectedBatch, setSelectedBatch] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"matchScore" | "deadline" | "stipend">("matchScore");
  const [viewMode, setViewMode] = useState<"grid" | "radar" | "timeline">("grid");

  // App interaction
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveSearch, setIsLiveSearch] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showOnlySaved, setShowOnlySaved] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState("");

  const [stats, setStats] = useState({
    totalFound: MOCK_OPPORTUNITIES.length,
    liveFetched: 0,
    evaluatedWithAI: MOCK_OPPORTUNITIES.length,
    durationMs: 380,
  });

  // Client API key overrides (session only)
  const [customTinyFishKey, setCustomTinyFishKey] = useState("");
  const [customGeminiKey, setCustomGeminiKey] = useState("");
  const [apiStatus, setApiStatus] = useState<{
    tinyfishConfigured: boolean;
    geminiConfigured: boolean;
    model: string;
  }>({
    tinyfishConfigured: false,
    geminiConfigured: false,
    model: "gemini-3.8-flash",
  });

  // Load saved bookmarks from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("growthsquare_saved_opportunities");
      if (saved) {
        setSavedIds(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  // Check health and API configuration status on mount
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        setApiStatus({
          tinyfishConfigured: data.tinyfishConfigured,
          geminiConfigured: data.geminiConfigured,
          model: data.model || "gemini-3.8-flash",
        });
      })
      .catch(() => {});
  }, []);

  // Save bookmarks
  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    let newSaved: string[];
    if (savedIds.includes(id)) {
      newSaved = savedIds.filter((item) => item !== id);
    } else {
      newSaved = [...savedIds, id];
    }
    setSavedIds(newSaved);
    try {
      localStorage.setItem("growthsquare_saved_opportunities", JSON.stringify(newSaved));
    } catch {
      // ignore
    }
  };

  // Compare toggle
  const toggleCompare = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((item) => item !== id));
    } else {
      if (compareIds.length >= 3) {
        setCompareIds([...compareIds.slice(1), id]);
      } else {
        setCompareIds([...compareIds, id]);
      }
    }
  };

  // Run Radar Scan
  const handleScan = async (overrideQuery?: string) => {
    const q = overrideQuery !== undefined ? overrideQuery : searchQuery;
    setIsLoading(true);
    setLogs(["Initiating radar sweep...", "Connecting to server-side pipeline..."]);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          profile,
          tinyfishApiKey: customTinyFishKey || undefined,
          geminiApiKey: customGeminiKey || undefined,
        }),
      });

      const data: RadarSearchResponse = await res.json();

      startTransition(() => {
        if (data.opportunities && data.opportunities.length > 0) {
          setOpportunities(data.opportunities);
        }
        setIsLiveSearch(Boolean(data.isLive));
        if (data.stats) setStats(data.stats);
        if (data.logs) setLogs(data.logs);
      });
    } catch (err: unknown) {
      console.error("Scan error:", err);
      setLogs((prev) => [
        ...prev,
        `Scan notice: Switched to verified benchmark opportunities feed.`,
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to parse numeric stipend
  const parseStipendAmount = (str: string) => {
    const match = str.match(/₹\s*([\d,]+)/);
    if (match) {
      return parseInt(match[1].replace(/,/g, ""), 10);
    }
    const matchUsd = str.match(/\$\s*([\d,]+)/);
    if (matchUsd) {
      return parseInt(matchUsd[1].replace(/,/g, ""), 10) * 85;
    }
    return 0;
  };

  // Filter & Sort opportunities
  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((opp) => {
        if (showOnlySaved && !savedIds.includes(opp.id)) return false;
        if (selectedCategory !== "all" && opp.category !== selectedCategory) return false;
        if (selectedMode !== "all" && opp.mode !== selectedMode) return false;

        // Minimum stipend filter
        if (selectedMinStipend > 0) {
          const val = parseStipendAmount(opp.stipendOrPrize);
          if (val < selectedMinStipend) return false;
        }

        // Batch eligibility filter
        if (selectedBatch !== "all") {
          const batchMatch =
            opp.eligibility.some((e) => e.includes(selectedBatch)) ||
            opp.eligibleYears.some((y) => {
              if (selectedBatch === "2027") return y.includes("3rd Year");
              if (selectedBatch === "2026") return y.includes("4th Year");
              if (selectedBatch === "2028") return y.includes("2nd Year");
              if (selectedBatch === "2029") return y.includes("1st Year");
              return false;
            });
          if (!batchMatch) return false;
        }

        // Text search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = opp.title.toLowerCase().includes(q);
          const matchOrg = opp.organization.toLowerCase().includes(q);
          const matchSkills = opp.requiredSkills.some((s) => s.toLowerCase().includes(q));
          const matchDesc = opp.description.toLowerCase().includes(q);
          const matchLoc = (opp.location || "").toLowerCase().includes(q);
          if (!matchTitle && !matchOrg && !matchSkills && !matchDesc && !matchLoc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "matchScore") return b.matchScore - a.matchScore;
        if (sortBy === "deadline") return (a.daysLeft || 999) - (b.daysLeft || 999);
        if (sortBy === "stipend") {
          return parseStipendAmount(b.stipendOrPrize) - parseStipendAmount(a.stipendOrPrize);
        }
        return 0;
      });
  }, [
    opportunities,
    selectedCategory,
    selectedMode,
    selectedMinStipend,
    selectedBatch,
    sortBy,
    searchQuery,
    showOnlySaved,
    savedIds,
  ]);

  // Recalculate match scores based on student profile
  const handleProfileSave = (updatedProfile: StudentProfile) => {
    setProfile(updatedProfile);
    setShowProfileModal(false);

    // Re-score current opportunity pool
    const reScored = opportunities.map((opp) => {
      let score = 70;
      if (updatedProfile.targetCategories.includes(opp.category)) score += 10;

      const matchingSkills = opp.requiredSkills.filter((s) =>
        updatedProfile.skills.some((ps) =>
          s.toLowerCase().includes(ps.toLowerCase()) || ps.toLowerCase().includes(s.toLowerCase())
        )
      );
      score += Math.min(15, matchingSkills.length * 4);

      if (opp.eligibleYears.some((y) => y.includes(updatedProfile.collegeYear))) {
        score += 5;
      }
      return {
        ...opp,
        matchScore: Math.min(99, score),
      };
    });

    setOpportunities(reScored);
  };

  const getCategoryColor = (cat: OpportunityCategory) => {
    switch (cat) {
      case "internship":
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/30";
      case "hackathon":
        return "bg-violet-500/10 text-violet-400 border-violet-500/30";
      case "competition":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "scholarship":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "fellowship":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "open_source":
        return "bg-indigo-500/10 text-indigo-400 border-indigo-500/30";
      default:
        return "bg-slate-500/10 text-slate-300 border-slate-500/30";
    }
  };

  // Google Calendar URL generator
  const getGoogleCalendarUrl = (opp: Opportunity) => {
    const title = encodeURIComponent(`[Deadline] ${opp.title} (${opp.organization})`);
    const details = encodeURIComponent(
      `Opportunity Radar Alert:\nRole: ${opp.title}\nCompany: ${opp.organization}\nStipend/Prize: ${opp.stipendOrPrize}\nApply here: ${opp.url}\n\nMatch Score: ${opp.matchScore}%`
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`;
  };

  // Share text helper
  const handleCopyShare = (opp: Opportunity) => {
    const text = `🎯 Found this on Opportunity Radar!\n\n📌 *${opp.title}*\n🏢 ${opp.organization}\n💰 Stipend/Prize: ${opp.stipendOrPrize}\n⏳ Deadline: ${opp.deadline} (${opp.daysLeft ? `${opp.daysLeft} days left` : "Open"})\n🔗 Apply here: ${opp.url}`;
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Compare candidates
  const compareOpportunities = opportunities.filter((o) => compareIds.includes(o.id));

  // Urgent count (< 15 days)
  const urgentCount = opportunities.filter((o) => (o.daysLeft || 99) <= 15).length;
  // High matches (>= 90%)
  const topMatchCount = opportunities.filter((o) => o.matchScore >= 90).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background glowing gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-[450px] h-[450px] bg-cyan-600/15 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[450px] h-[450px] bg-violet-600/15 rounded-full blur-[160px]" />
        <div className="absolute -bottom-40 left-1/3 w-[550px] h-[550px] bg-blue-600/10 rounded-full blur-[160px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(#38bdf8 1px, transparent 1px), radial-gradient(#6366f1 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            backgroundPosition: "0 0, 20px 20px",
          }}
        />
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center relative overflow-hidden">
                <Radar className="w-5 h-5 text-cyan-400 animate-spin-slow" />
                <div className="absolute inset-0 bg-cyan-500/20 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                  Opportunity Radar
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  India Live Edition
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Currently open opportunities for Indian college students
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Indicator Pill */}
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                isLiveSearch || apiStatus.tinyfishConfigured
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-300 border-amber-500/30"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveSearch || apiStatus.tinyfishConfigured
                    ? "bg-emerald-400 animate-ping"
                    : "bg-amber-400"
                }`}
              />
              <span className="hidden md:inline">
                {isLiveSearch || apiStatus.tinyfishConfigured
                  ? "Live Index Connected"
                  : "Curated Benchmark Feed"}
              </span>
              <span className="md:hidden">
                {isLiveSearch || apiStatus.tinyfishConfigured ? "Live" : "Feed"}
              </span>
            </div>

            {/* Bookmarks Toggle */}
            <button
              type="button"
              onClick={() => setShowOnlySaved(!showOnlySaved)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showOnlySaved
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50"
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${showOnlySaved ? "fill-cyan-400" : ""}`} />
              <span>Saved</span>
              {savedIds.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-cyan-500/30 text-cyan-200 text-[10px]">
                  {savedIds.length}
                </span>
              )}
            </button>

            {/* Profile Button */}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">
                {profile.degree} • {profile.collegeYear}
              </span>
              <span className="md:hidden">Profile</span>
            </button>

            {/* API Keys */}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors flex items-center gap-1.5"
              title="API Keys & Settings"
            >
              <KeyRound className="w-4 h-4 text-slate-400" />
              <span className="hidden lg:inline">API Keys</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full space-y-6">
        {/* Hero & Radar Banner */}
        <section className="relative overflow-hidden rounded-2xl glass-panel p-6 sm:p-8 border border-slate-800/80">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Sparkles className="w-3.5 h-3.5" />
                Live Web Indexing for Indian Campuses (Summer & Autumn 2026)
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Scan Active Opportunities Tailored to{" "}
                <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
                  Your College Profile
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Discover currently open internships, high-prize hackathons, corporate challenges,
                scholarships, and open-source fellowships across India with real-time match scores
                and application strategies.
              </p>

              {/* Student Profile Quick Chips */}
              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-medium">Radar Locked On:</span>
                <span className="px-2.5 py-1 rounded-md bg-slate-800/90 text-slate-200 border border-slate-700/80 font-medium">
                  {profile.degree} in {profile.branch}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-800/90 text-slate-200 border border-slate-700/80 font-medium">
                  {profile.collegeYear} (Batch {profile.gradYear})
                </span>
                <span className="px-2.5 py-1 rounded-md bg-cyan-950/60 text-cyan-300 border border-cyan-800/40">
                  {profile.skills.slice(0, 3).join(", ")} +{profile.skills.length - 3} skills
                </span>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="text-cyan-400 hover:text-cyan-300 underline font-medium ml-1"
                >
                  Edit Profile
                </button>
              </div>

              {/* Live Metric Highlights */}
              <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                  <span className="text-xs text-slate-400 block">Total On Scope</span>
                  <span className="text-xl font-bold text-white mt-0.5 block">
                    {opportunities.length} Open
                  </span>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                  <span className="text-xs text-slate-400 block">Peak Stipend</span>
                  <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
                    ₹1,50,000<span className="text-xs font-normal text-slate-400">/mo</span>
                  </span>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                  <span className="text-xs text-slate-400 block">Top Matches (90%+)</span>
                  <span className="text-xl font-bold text-cyan-400 mt-0.5 block">
                    {topMatchCount} Opportunities
                  </span>
                </div>
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
                  <span className="text-xs text-slate-400 block">Closing Soon</span>
                  <span className="text-xl font-bold text-amber-400 mt-0.5 block">
                    {urgentCount} Programs
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Radar Hologram Widget */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center">
              <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-cyan-500/30 bg-slate-950/80 flex items-center justify-center shadow-2xl shadow-cyan-500/10 overflow-hidden">
                {/* Concentric circles */}
                <div className="absolute inset-4 rounded-full border border-cyan-500/20" />
                <div className="absolute inset-12 rounded-full border border-cyan-500/20" />
                <div className="absolute inset-20 rounded-full border border-cyan-500/20" />

                {/* Crosshairs */}
                <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-500/20" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-500/20" />

                {/* Rotating Sweep Needle */}
                <div
                  className={`absolute inset-0 rounded-full ${
                    isLoading ? "animate-radar-sweep" : ""
                  }`}
                  style={{
                    background:
                      "conic-gradient(from 0deg at 50% 50%, rgba(6, 182, 212, 0.4) 0deg, rgba(6, 182, 212, 0) 60deg, transparent 60deg)",
                  }}
                />

                {/* Simulated Radar Blips */}
                <div
                  className="absolute top-10 right-14 w-3 h-3 rounded-full bg-cyan-400 animate-radar-blip shadow-lg shadow-cyan-400/50 cursor-pointer"
                  title="Devfolio / SIH Hackathon detected"
                />
                <div
                  className="absolute bottom-12 left-10 w-3 h-3 rounded-full bg-emerald-400 animate-radar-blip shadow-lg shadow-emerald-400/50 cursor-pointer"
                  style={{ animationDelay: "0.8s" }}
                  title="Summer 2026 Internship detected"
                />
                <div
                  className="absolute top-20 left-12 w-2.5 h-2.5 rounded-full bg-amber-400 animate-radar-blip shadow-lg shadow-amber-400/50 cursor-pointer"
                  style={{ animationDelay: "1.4s" }}
                  title="Unstop Competition detected"
                />
                <div
                  className="absolute bottom-16 right-16 w-2.5 h-2.5 rounded-full bg-violet-400 animate-radar-blip shadow-lg shadow-violet-400/50 cursor-pointer"
                  style={{ animationDelay: "1.8s" }}
                  title="GSoC / LFX Open Source detected"
                />

                {/* Radar Center */}
                <div className="relative z-10 w-11 h-11 rounded-full bg-slate-900 border border-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                  <Radar className={`w-6 h-6 text-cyan-400 ${isLoading ? "animate-spin" : ""}`} />
                </div>
              </div>

              {/* Status pill under radar */}
              <div className="mt-3 text-center">
                <span className="text-xs text-slate-400 font-mono">
                  {isLoading
                    ? "Sweeping Indian Web Index..."
                    : `${filteredOpportunities.length} opportunities calibrated`}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Search Bar & Instant Launch Controls */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by role, company, skill or topic (e.g. 'React', 'Bengaluru', 'Microsoft', 'GSoC', 'Scholarship')..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleScan()}
                className="w-full pl-11 pr-10 py-3 bg-slate-900/90 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Launch Scan Button */}
            <button
              type="button"
              onClick={() => handleScan()}
              disabled={isLoading}
              className="px-6 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Scanning Radar...</span>
                </>
              ) : (
                <>
                  <Radar className="w-4 h-4" />
                  <span>Scan Live Radar</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Indian Student Preset Searches */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-slate-400 flex items-center gap-1 font-medium mr-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Quick Presets:
            </span>
            {PRESET_QUERIES.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSearchQuery(preset.query);
                  handleScan(preset.query);
                }}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 hover:text-cyan-300 text-slate-300 border border-slate-800 hover:border-cyan-500/40 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* View Switcher, Filter Pills & Controls */}
        <section className="space-y-4">
          {/* Top row: Category tabs & View mode toggle */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            {/* Category tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {CATEGORIES.map((cat) => {
                const count =
                  cat.id === "all"
                    ? opportunities.length
                    : opportunities.filter((o) => o.category === cat.id).length;
                const isActive = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-2 transition-all cursor-pointer ${
                      isActive
                        ? "bg-cyan-500 text-slate-950 font-semibold border-cyan-400 shadow-md shadow-cyan-500/20"
                        : "bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800"
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? "bg-slate-950/20 text-slate-950 font-bold" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* View Switcher Buttons */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-cyan-500/20 text-cyan-300 font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Grid Cards View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("radar")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "radar"
                    ? "bg-cyan-500/20 text-cyan-300 font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Interactive Hologram Scope"
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Radar Scope</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "timeline"
                    ? "bg-cyan-500/20 text-cyan-300 font-medium"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Deadline Timeline"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Timeline</span>
              </button>
            </div>
          </div>

          {/* Secondary Filter Bar: Work Mode, Batch, Minimum Stipend, Sort */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              {/* Mode Select */}
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value)}
                  className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-slate-900">All Work Modes</option>
                  <option value="Remote" className="bg-slate-900">Remote Only</option>
                  <option value="Hybrid" className="bg-slate-900">Hybrid</option>
                  <option value="In-Person" className="bg-slate-900">In-Person</option>
                  <option value="All India" className="bg-slate-900">All India</option>
                </select>
              </div>

              {/* Batch Year Select */}
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-slate-900">All Batches</option>
                  <option value="2027" className="bg-slate-900">Batch 2027 (Pre-final)</option>
                  <option value="2026" className="bg-slate-900">Batch 2026 (Final Year)</option>
                  <option value="2028" className="bg-slate-900">Batch 2028 (2nd Year)</option>
                  <option value="2029" className="bg-slate-900">Batch 2029 (1st Year)</option>
                </select>
              </div>

              {/* Minimum Stipend Select */}
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedMinStipend}
                  onChange={(e) => setSelectedMinStipend(Number(e.target.value))}
                  className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
                >
                  <option value={0} className="bg-slate-900">Any Stipend / Prize</option>
                  <option value={25000} className="bg-slate-900">₹25,000+ / mo</option>
                  <option value={50000} className="bg-slate-900">₹50,000+ / mo</option>
                  <option value={100000} className="bg-slate-900">₹1,00,000+ / mo</option>
                  <option value={500000} className="bg-slate-900">₹5,00,000+ Cash Pool</option>
                </select>
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-xs hidden sm:inline">Sort:</span>
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "matchScore" | "deadline" | "stipend")}
                  className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
                >
                  <option value="matchScore" className="bg-slate-900">Match Score (Highest)</option>
                  <option value="deadline" className="bg-slate-900">Deadline (Urgent First)</option>
                  <option value="stipend" className="bg-slate-900">Stipend / Value</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* VIEW 1: INTERACTIVE RADAR SCOPE VIEW */}
        {/* ========================================================= */}
        {viewMode === "radar" && (
          <section className="glass-panel p-6 rounded-2xl border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-cyan-400" />
                  Tactical Opportunity Radar Scope
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Distance to crosshairs represents Match Score (Closer = Higher Match). Click any
                  blip to inspect.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 text-cyan-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" /> Internships
                </span>
                <span className="flex items-center gap-1 text-violet-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block" /> Hackathons
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Competitions
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Grants & OS
                </span>
              </div>
            </div>

            <div className="relative w-full aspect-square max-w-[620px] mx-auto rounded-full bg-slate-950 border-2 border-cyan-500/40 shadow-2xl shadow-cyan-500/20 flex items-center justify-center overflow-hidden my-6">
              {/* Concentric Match Rings */}
              <div className="absolute inset-8 rounded-full border border-dashed border-cyan-500/20 flex items-center justify-center">
                <span className="absolute top-2 text-[10px] text-cyan-400/50 font-mono">90% Match</span>
              </div>
              <div className="absolute inset-28 rounded-full border border-dashed border-cyan-500/20 flex items-center justify-center">
                <span className="absolute top-2 text-[10px] text-cyan-400/50 font-mono">80% Match</span>
              </div>
              <div className="absolute inset-48 rounded-full border border-dashed border-cyan-500/20 flex items-center justify-center">
                <span className="absolute top-2 text-[10px] text-cyan-400/50 font-mono">70% Match</span>
              </div>

              {/* Crosshairs */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-500/25" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-500/25" />

              {/* Sweep Line */}
              <div
                className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
                style={{
                  background:
                    "conic-gradient(from 0deg at 50% 50%, rgba(6, 182, 212, 0.35) 0deg, rgba(6, 182, 212, 0) 55deg, transparent 55deg)",
                }}
              />

              {/* Center Beacon */}
              <div className="relative z-10 w-12 h-12 rounded-full bg-slate-900 border-2 border-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-400/50">
                <GraduationCap className="w-6 h-6 text-cyan-300" />
              </div>

              {/* Plotted Opportunities as Interactive Radar Targets */}
              {filteredOpportunities.slice(0, 24).map((opp, idx) => {
                // Quadrant positioning based on category
                let baseAngle = 0;
                if (opp.category === "internship") baseAngle = 45;
                else if (opp.category === "hackathon") baseAngle = 135;
                else if (opp.category === "competition") baseAngle = 225;
                else baseAngle = 315;

                // Spread out angle slightly per item
                const angle = (baseAngle + ((idx % 6) - 2.5) * 14) * (Math.PI / 180);

                // Distance from center inversely proportional to matchScore (99% = 70px, 70% = 220px)
                const radius = 60 + ((100 - opp.matchScore) / 30) * 160;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;

                let blipColor = "bg-cyan-400 shadow-cyan-400/60";
                if (opp.category === "hackathon") blipColor = "bg-violet-400 shadow-violet-400/60";
                else if (opp.category === "competition") blipColor = "bg-amber-400 shadow-amber-400/60";
                else if (opp.category === "scholarship" || opp.category === "fellowship" || opp.category === "open_source")
                  blipColor = "bg-emerald-400 shadow-emerald-400/60";

                return (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => setSelectedOpp(opp)}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                    }}
                    className={`group absolute w-3.5 h-3.5 rounded-full ${blipColor} shadow-md transition-all hover:scale-150 z-20 cursor-pointer`}
                    title={`${opp.title} (${opp.matchScore}% Match)`}
                  >
                    <span className="sr-only">{opp.title}</span>
                    {/* Tooltip on hover */}
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 rounded-lg bg-slate-900 border border-cyan-500/40 text-[11px] text-white shadow-xl pointer-events-none z-30 text-left">
                      <span className="font-bold block truncate">{opp.title}</span>
                      <span className="text-cyan-400 font-semibold">{opp.matchScore}% Match</span> •{" "}
                      <span className="text-slate-300">{opp.organization}</span>
                      <span className="text-emerald-400 block truncate mt-0.5">{opp.stipendOrPrize}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: DEADLINE TIMELINE VIEW */}
        {/* ========================================================= */}
        {viewMode === "timeline" && (
          <section className="space-y-6">
            {/* Urgent: Closing in < 14 days */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
                <Flame className="w-4 h-4" />
                <span>Urgent Deadlines (Closing in &lt; 14 Days)</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold">
                  {filteredOpportunities.filter((o) => (o.daysLeft || 99) <= 14).length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredOpportunities
                  .filter((o) => (o.daysLeft || 99) <= 14)
                  .map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => setSelectedOpp(opp)}
                      className="glass-card p-5 rounded-xl border border-amber-500/30 hover:border-amber-400/60 cursor-pointer relative"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Closes in {opp.daysLeft} days!
                        </span>
                        <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                          {opp.matchScore}% Match
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm line-clamp-1">{opp.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{opp.organization}</p>
                      <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                        <span className="text-emerald-400 font-semibold truncate max-w-[170px]">
                          {opp.stipendOrPrize}
                        </span>
                        <span className="text-cyan-400 font-medium">Quick View &rarr;</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Next 15 to 35 Days */}
            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-2 text-sm font-bold text-cyan-400">
                <Clock className="w-4 h-4" />
                <span>Upcoming Deadlines (Next 15–35 Days)</span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-semibold">
                  {
                    filteredOpportunities.filter(
                      (o) => (o.daysLeft || 99) > 14 && (o.daysLeft || 99) <= 35
                    ).length
                  }
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredOpportunities
                  .filter((o) => (o.daysLeft || 99) > 14 && (o.daysLeft || 99) <= 35)
                  .map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => setSelectedOpp(opp)}
                      className="glass-card p-5 rounded-xl border border-slate-800 hover:border-cyan-500/50 cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-cyan-400" /> {opp.deadline}
                        </span>
                        <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                          {opp.matchScore}% Match
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm line-clamp-1">{opp.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{opp.organization}</p>
                      <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                        <span className="text-emerald-400 font-semibold truncate max-w-[170px]">
                          {opp.stipendOrPrize}
                        </span>
                        <span className="text-cyan-400 font-medium">Quick View &rarr;</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Rolling & 35+ Days */}
            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-300">
                <CalendarDays className="w-4 h-4 text-slate-400" />
                <span>Rolling & Extended Programs (35+ Days)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredOpportunities
                  .filter((o) => (o.daysLeft || 99) > 35)
                  .map((opp) => (
                    <div
                      key={opp.id}
                      onClick={() => setSelectedOpp(opp)}
                      className="glass-card p-5 rounded-xl border border-slate-800 hover:border-cyan-500/50 cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" /> {opp.deadline}
                        </span>
                        <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                          {opp.matchScore}% Match
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm line-clamp-1">{opp.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{opp.organization}</p>
                      <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                        <span className="text-emerald-400 font-semibold truncate max-w-[170px]">
                          {opp.stipendOrPrize}
                        </span>
                        <span className="text-cyan-400 font-medium">Quick View &rarr;</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: RICH GRID CARDS VIEW (DEFAULT) */}
        {/* ========================================================= */}
        {viewMode === "grid" && (
          <section className="space-y-4">
            {filteredOpportunities.length === 0 ? (
              <div className="text-center py-16 rounded-2xl glass-panel border border-slate-800">
                <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white">No Matching Opportunities Found</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto mt-1">
                  Try clearing your search query, adjusting work mode or batch filters, or click
                  "Scan Live Radar" to fetch updated postings from the web.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                    setSelectedMode("all");
                    setSelectedBatch("all");
                    setSelectedMinStipend(0);
                    setShowOnlySaved(false);
                  }}
                  className="mt-4 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredOpportunities.map((opp) => {
                  const isSaved = savedIds.includes(opp.id);
                  const isComparing = compareIds.includes(opp.id);

                  return (
                    <div
                      key={opp.id}
                      onClick={() => setSelectedOpp(opp)}
                      className="glass-card rounded-2xl p-5 flex flex-col justify-between relative group cursor-pointer border border-slate-800/80 hover:border-cyan-500/50"
                    >
                      {/* Top Row: Category, Days Left, Bookmark, Compare */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full border ${getCategoryColor(
                              opp.category
                            )}`}
                          >
                            {opp.category.replace("_", " ")}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {/* Compare Checkbox */}
                            <button
                              type="button"
                              onClick={(e) => toggleCompare(opp.id, e)}
                              className={`p-1 rounded-md text-[10px] flex items-center gap-1 border transition ${
                                isComparing
                                  ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/50"
                                  : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
                              }`}
                              title="Compare side-by-side"
                            >
                              <Scale className="w-3.5 h-3.5" />
                            </button>

                            {/* Bookmark Button */}
                            <button
                              type="button"
                              onClick={(e) => toggleBookmark(opp.id, e)}
                              className="p-1 rounded-md bg-slate-900/60 text-slate-400 hover:text-cyan-400 border border-slate-800 transition"
                              title={isSaved ? "Remove bookmark" : "Save opportunity"}
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  isSaved ? "fill-cyan-400 text-cyan-400" : ""
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Title & Organization */}
                        <div>
                          <h3 className="font-bold text-white text-base leading-snug line-clamp-2 group-hover:text-cyan-300 transition-colors">
                            {opp.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                            <Building2 className="w-3.5 h-3.5 text-slate-500" />
                            <span className="font-medium text-slate-300">{opp.organization}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-500" />
                              {opp.mode}
                            </span>
                          </div>
                        </div>

                        {/* Value Pill (Stipend / Prize Pool) */}
                        <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between">
                          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                            <IndianRupee className="w-3.5 h-3.5 text-emerald-400" /> Value /
                            Stipend:
                          </span>
                          <span className="text-xs font-bold text-emerald-400">
                            {opp.stipendOrPrize}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {opp.description}
                        </p>

                        {/* Required Skills Chips */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {opp.requiredSkills.slice(0, 3).map((skill, sIdx) => {
                            const isUserSkill = profile.skills.some((ps) =>
                              skill.toLowerCase().includes(ps.toLowerCase())
                            );
                            return (
                              <span
                                key={sIdx}
                                className={`text-[10px] px-2 py-0.5 rounded-md border ${
                                  isUserSkill
                                    ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/30 font-medium"
                                    : "bg-slate-900 text-slate-400 border-slate-800"
                                }`}
                              >
                                {skill}
                              </span>
                            );
                          })}
                          {opp.requiredSkills.length > 3 && (
                            <span className="text-[10px] text-slate-500 px-1 py-0.5">
                              +{opp.requiredSkills.length - 3}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom Row: Match Score & Deadline */}
                      <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        {/* Match Score Badge */}
                        <div className="flex items-center gap-2">
                          <div className="relative w-8 h-8 rounded-full bg-slate-900 border border-cyan-500/30 flex items-center justify-center font-bold text-xs text-cyan-400">
                            {opp.matchScore}
                            <span className="text-[8px]">%</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-medium">
                              Match Score
                            </span>
                            <span className="text-[10px] text-cyan-400 font-semibold">
                              {opp.matchScore >= 90
                                ? "Strong Fit"
                                : opp.matchScore >= 80
                                ? "Good Fit"
                                : "Eligible"}
                            </span>
                          </div>
                        </div>

                        {/* Deadline tag */}
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Deadline</span>
                          <span
                            className={`text-xs font-semibold flex items-center justify-end gap-1 ${
                              (opp.daysLeft || 99) <= 14
                                ? "text-amber-400"
                                : "text-slate-200"
                            }`}
                          >
                            {(opp.daysLeft || 99) <= 14 && <Flame className="w-3 h-3" />}
                            {opp.daysLeft ? `${opp.daysLeft}d left` : opp.deadline}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Floating Compare Bar */}
        {compareIds.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border border-cyan-500/40 rounded-2xl p-3 px-5 shadow-2xl backdrop-blur-md flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-cyan-400" />
              <span className="text-white font-semibold">
                {compareIds.length} of 3 Opportunities Selected
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 transition"
              >
                Compare Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Radar Diagnostics / Telemetry Console */}
        <section className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowLogs(!showLogs)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 bg-slate-900/50 transition cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="font-mono font-medium">Radar Diagnostics & Pipeline Telemetry</span>
              <span className="px-2 py-0.2 rounded-full bg-slate-800 text-[10px] text-slate-300">
                {stats.durationMs}ms
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showLogs ? "rotate-180" : ""}`}
            />
          </button>

          {showLogs && (
            <div className="p-4 bg-slate-950/90 font-mono text-xs space-y-2 border-t border-slate-800/80">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-400 pb-2 border-b border-slate-800">
                <div>
                  Search Mode:{" "}
                  <span className="text-cyan-400 font-semibold">
                    {isLiveSearch ? "Live TinyFish" : "Benchmark Feed"}
                  </span>
                </div>
                <div>
                  Evaluated:{" "}
                  <span className="text-emerald-400 font-semibold">{stats.evaluatedWithAI}</span>
                </div>
                <div>
                  AI Engine:{" "}
                  <span className="text-violet-400 font-semibold">{apiStatus.model}</span>
                </div>
                <div>
                  Latency:{" "}
                  <span className="text-cyan-400 font-semibold">{stats.durationMs}ms</span>
                </div>
              </div>

              <div className="space-y-1 text-slate-300 max-h-48 overflow-y-auto">
                {logs.map((log, lIdx) => (
                  <div key={lIdx} className="flex items-start gap-2">
                    <span className="text-cyan-500/70 select-none">&gt;</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ========================================================= */}
      {/* MODAL 1: DETAILED OPPORTUNITY INSPECTOR MODAL */}
      {/* ========================================================= */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-800 sticky top-0 bg-slate-900/95 backdrop-blur-md z-10 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full border ${getCategoryColor(
                      selectedOpp.category
                    )}`}
                  >
                    {selectedOpp.category.replace("_", " ")}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                    <MapPin className="w-3.5 h-3.5" />
                    {selectedOpp.location || selectedOpp.mode}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white leading-tight">{selectedOpp.title}</h2>
                <p className="text-xs text-slate-400">
                  Offered by <span className="text-slate-200 font-medium">{selectedOpp.organization}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 flex-1">
              {/* Highlight Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Stipend / Cash Prize</span>
                  <span className="text-sm font-bold text-emerald-400 mt-0.5 block truncate">
                    {selectedOpp.stipendOrPrize}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Deadline</span>
                  <span className="text-sm font-bold text-amber-400 mt-0.5 block">
                    {selectedOpp.deadline} ({selectedOpp.daysLeft}d left)
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Calculated Match</span>
                  <span className="text-sm font-bold text-cyan-400 mt-0.5 block">
                    {selectedOpp.matchScore}% Match
                  </span>
                </div>
              </div>

              {/* Match Reason Box */}
              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Why this matches your {profile.degree} profile:
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{selectedOpp.matchReason}</p>
              </div>

              {/* Overview */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Opportunity Overview
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">{selectedOpp.description}</p>
              </div>

              {/* Eligibility Checklist */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Eligibility Criteria (Indian Campuses)
                </h4>
                <ul className="space-y-1.5">
                  {selectedOpp.eligibility.map((rule, rIdx) => (
                    <li key={rIdx} className="text-xs text-slate-300 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Required Skills */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Target & Required Skills
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedOpp.requiredSkills.map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actionable Prep Tips */}
              {selectedOpp.applicationTips && selectedOpp.applicationTips.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <Flame className="w-4 h-4" /> Application Strategies & Action Tips
                  </h4>
                  <div className="space-y-1.5">
                    {selectedOpp.applicationTips.map((tip, tIdx) => (
                      <div
                        key={tIdx}
                        className="text-xs text-slate-300 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800 flex items-start gap-2"
                      >
                        <span className="text-amber-400 font-bold">{tIdx + 1}.</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="p-6 border-t border-slate-800 bg-slate-900/95 sticky bottom-0 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {/* Add to Calendar */}
                <a
                  href={getGoogleCalendarUrl(selectedOpp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
                >
                  <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Add Deadline to Calendar</span>
                </a>

                {/* Share Button */}
                <button
                  type="button"
                  onClick={() => handleCopyShare(selectedOpp)}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Share Details</span>
                    </>
                  )}
                </button>
              </div>

              {/* Direct Apply Button */}
              <a
                href={selectedOpp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition cursor-pointer"
              >
                <span>Apply on {selectedOpp.sourceDomain}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: SIDE-BY-SIDE COMPARISON MODAL */}
      {/* ========================================================= */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-cyan-400" />
                <h2 className="text-lg font-bold text-white">Compare Opportunities Side-by-Side</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-x-auto">
              <div className="grid grid-cols-3 gap-4 min-w-[600px]">
                {compareOpportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="glass-panel p-4 rounded-xl border border-slate-800 space-y-4"
                  >
                    <div>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${getCategoryColor(
                          opp.category
                        )}`}
                      >
                        {opp.category}
                      </span>
                      <h4 className="font-bold text-white text-sm mt-2 line-clamp-2">{opp.title}</h4>
                      <p className="text-xs text-slate-400">{opp.organization}</p>
                    </div>

                    <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
                      <div>
                        <span className="text-slate-400 block">Match Score:</span>
                        <span className="font-bold text-cyan-400 text-sm">{opp.matchScore}% Match</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Stipend / Prize:</span>
                        <span className="font-semibold text-emerald-400">{opp.stipendOrPrize}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Mode & Location:</span>
                        <span className="text-slate-200">{opp.mode} ({opp.location || "India"})</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Deadline:</span>
                        <span className="font-semibold text-amber-400">
                          {opp.deadline} ({opp.daysLeft}d left)
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-3 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-300 block">Required Skills:</span>
                      <div className="flex flex-wrap gap-1">
                        {opp.requiredSkills.map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <a
                      href={opp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-2 text-center rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition"
                    >
                      Apply Now &rarr;
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: STUDENT PROFILE CUSTOMIZER MODAL */}
      {/* ========================================================= */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-cyan-400" />
                <h2 className="text-lg font-bold text-white">Customize Your Student Profile</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs text-slate-200">
              {/* Name */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Your Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Degree & Year */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Degree</label>
                  <select
                    value={profile.degree}
                    onChange={(e) => setProfile({ ...profile, degree: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="B.Tech">B.Tech / B.E.</option>
                    <option value="M.Tech">M.Tech / M.E.</option>
                    <option value="BCA">BCA</option>
                    <option value="MCA">MCA</option>
                    <option value="B.Sc">B.Sc Computer Science</option>
                    <option value="MBA">MBA / BBA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">College Year</label>
                  <select
                    value={profile.collegeYear}
                    onChange={(e) => setProfile({ ...profile, collegeYear: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year (Pre-final)">3rd Year (Pre-final)</option>
                    <option value="4th Year">4th Year (Final Year)</option>
                    <option value="Recent Graduate">Recent Graduate</option>
                  </select>
                </div>
              </div>

              {/* Branch */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Engineering Branch</label>
                <select
                  value={profile.branch}
                  onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                >
                  {POPULAR_BRANCHES.map((b, idx) => (
                    <option key={idx} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* Graduation Batch Year */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Graduation Year</label>
                <input
                  type="number"
                  value={profile.gradYear}
                  onChange={(e) => setProfile({ ...profile, gradYear: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Skills Tags */}
              <div className="space-y-2">
                <label className="block text-slate-400 font-medium">
                  Your Technical Skills & Specialties
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="px-2.5 py-1 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-medium flex items-center gap-1.5"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() =>
                          setProfile({
                            ...profile,
                            skills: profile.skills.filter((_, idx) => idx !== sIdx),
                          })
                        }
                        className="text-cyan-400 hover:text-white"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add new skill */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Add a new skill (e.g. Flutter, PyTorch)..."
                    value={newSkillInput}
                    onChange={(e) => setNewSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newSkillInput.trim()) {
                        e.preventDefault();
                        if (!profile.skills.includes(newSkillInput.trim())) {
                          setProfile({
                            ...profile,
                            skills: [...profile.skills, newSkillInput.trim()],
                          });
                        }
                        setNewSkillInput("");
                      }
                    }}
                    className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newSkillInput.trim() && !profile.skills.includes(newSkillInput.trim())) {
                        setProfile({
                          ...profile,
                          skills: [...profile.skills, newSkillInput.trim()],
                        });
                        setNewSkillInput("");
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 font-medium"
                  >
                    Add
                  </button>
                </div>

                {/* Quick Add popular skill pills */}
                <div className="flex flex-wrap gap-1 pt-1">
                  <span className="text-[10px] text-slate-400 mr-1 self-center">Popular:</span>
                  {POPULAR_SKILLS.map((ps, idx) => {
                    const active = profile.skills.includes(ps);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (active) {
                            setProfile({
                              ...profile,
                              skills: profile.skills.filter((s) => s !== ps),
                            });
                          } else {
                            setProfile({
                              ...profile,
                              skills: [...profile.skills, ps],
                            });
                          }
                        }}
                        className={`text-[10px] px-2 py-0.5 rounded-md border transition cursor-pointer ${
                          active
                            ? "bg-cyan-500/30 text-cyan-200 border-cyan-400"
                            : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                        }`}
                      >
                        {ps} {active ? "✓" : "+"}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-800 flex items-center justify-end gap-3 bg-slate-900/90">
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleProfileSave(profile)}
                className="px-5 py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition"
              >
                Save & Recalculate Radar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: API KEYS & SETTINGS */}
      {/* ========================================================= */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-md w-full shadow-2xl relative p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-base">API Configuration</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Live crawler queries TinyFish for non-expired 2026 listings in India and evaluates
              them with Google Gemini Flash. Keys are saved securely in your local environment.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  TinyFish API Key
                </label>
                <input
                  type="password"
                  placeholder={apiStatus.tinyfishConfigured ? "• • • • • • (Configured in .env.local)" : "sk-tinyfish-..."}
                  value={customTinyFishKey}
                  onChange={(e) => setCustomTinyFishKey(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Google Gemini API Key
                </label>
                <input
                  type="password"
                  placeholder={apiStatus.geminiConfigured ? "• • • • • • (Configured in .env.local)" : "AIzaSy..."}
                  value={customGeminiKey}
                  onChange={(e) => setCustomGeminiKey(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            🛰️ Opportunity Radar &bull; Built for Indian College Campuses (Batches 2026–2029)
          </p>
          <p className="text-slate-400">
            Powered by TinyFish Live Web Search & Google Gen AI
          </p>
        </div>
      </footer>
    </div>
  );
}
