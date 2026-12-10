import { useMemo, useState } from "react";

type Article = {
  id: string;
  hotel: string;
  topic: string;
  market: string;
  published: string;
  month: string;
  url: string;
  image: string;
  record: string;
};

const articles: Article[] = [
  {
    id: "LC-2481",
    hotel: "Aman New York",
    topic: "City escapes",
    market: "New York, US",
    published: "Dec 12, 2026",
    month: "Dec",
    url: "https://luxurycolumnist.com/aman-new-york-review/",
    image: "/__mockup/images/publisher-workspace/aman-1.webp",
    record: "ACT-2481",
  },
  {
    id: "LC-2457",
    hotel: "Lotte New York Palace",
    topic: "Historic hotels",
    market: "New York, US",
    published: "Nov 18, 2026",
    month: "Nov",
    url: "https://luxurycolumnist.com/lotte-palace-new-york/",
    image: "/__mockup/images/publisher-workspace/lotte-1.webp",
    record: "ACT-2457",
  },
  {
    id: "LC-2412",
    hotel: "Walker Hotel Greenwich Village",
    topic: "Design & architecture",
    market: "New York, US",
    published: "Oct 07, 2026",
    month: "Oct",
    url: "https://luxurycolumnist.com/walker-hotel-greenwich-village/",
    image: "/__mockup/images/publisher-workspace/walker-1.webp",
    record: "ACT-2412",
  },
  {
    id: "LC-2360",
    hotel: "Casa Lume",
    topic: "Design & architecture",
    market: "Lisbon, Portugal",
    published: "Sep 22, 2026",
    month: "Sep",
    url: "https://luxurycolumnist.com/casa-lume-lisbon/",
    image: "/__mockup/images/publisher-workspace/architecture.jpg",
    record: "ACT-2360",
  },
  {
    id: "LC-2319",
    hotel: "Paloma House",
    topic: "Food & drink",
    market: "Charleston, US",
    published: "Aug 14, 2026",
    month: "Aug",
    url: "https://luxurycolumnist.com/paloma-house-charleston/",
    image: "/__mockup/images/publisher-workspace/dining.jpg",
    record: "ACT-2319",
  },
  {
    id: "LC-2268",
    hotel: "Hudson Sanctuary",
    topic: "Wellness retreats",
    market: "Hudson Valley, US",
    published: "Jul 03, 2026",
    month: "Jul",
    url: "https://luxurycolumnist.com/hudson-sanctuary-review/",
    image: "/__mockup/images/publisher-workspace/wellness-pool.jpg",
    record: "ACT-2268",
  },
];

const cadence = [
  { month: "Jul", count: 1 },
  { month: "Aug", count: 1 },
  { month: "Sep", count: 1 },
  { month: "Oct", count: 1 },
  { month: "Nov", count: 1 },
  { month: "Dec", count: 1 },
];

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
      <circle cx="8.8" cy="8.8" r="5.7" stroke="currentColor" strokeWidth="1.6" />
      <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ArrowUpRight() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4">
      <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronDown() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ActivationsTimelineHub() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All topics");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "progress" | "published">("all");
  const [expandedWork, setExpandedWork] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const topics = useMemo(
    () => ["All topics", ...Array.from(new Set(articles.map((article) => article.topic)))],
    [],
  );

  const filteredArticles = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesQuery =
        !normalized ||
        `${article.hotel} ${article.topic} ${article.market} ${article.published}`.toLowerCase().includes(normalized);
      const matchesTopic = topic === "All topics" || article.topic === topic;
      const matchesMonth = !selectedMonth || article.month === selectedMonth;
      return matchesQuery && matchesTopic && matchesMonth;
    });
  }, [query, topic, selectedMonth]);

  const toggleMonth = (month: string) => {
    setSelectedMonth((current) => (current === month ? null : month));
    setActiveTab("published");
  };

  return (
    <div className="min-h-[100dvh] bg-[#f6f5fa] text-[#191b3a]" style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;650;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        .vista-shadow { box-shadow: 0 4px 18px rgba(33, 35, 75, .045), 0 1px 2px rgba(33, 35, 75, .035); }
        .vista-reveal { animation: vistaIn .42s cubic-bezier(.2,.7,.2,1) both; }
        @keyframes vistaIn { from { opacity: 0; transform: translateY(9px); } to { opacity: 1; transform: translateY(0); } }
        .cadence-bar { transition: transform .18s ease, opacity .18s ease; transform-origin: bottom; }
        .cadence-bar:hover { transform: scaleY(1.06); }
        .ledger-row { transition: background-color .16s ease; }
        @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
      `}</style>

      <header className="sticky top-0 z-20 border-b border-[#e8e7ef] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-[1440px] items-center justify-between px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-8">
            <img
              src="/__mockup/images/publisher-workspace/curacity-vista-logo.png"
              alt="Curacity VISTA"
              className="h-[35px] w-auto object-contain"
            />
            <div className="hidden h-8 w-px bg-[#e6e5ed] md:block" />
            <div className="hidden items-center gap-3 md:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#eeeafb] text-[13px] font-bold text-[#6031a5]">LC</div>
              <div>
                <div className="text-[15px] font-semibold leading-tight text-[#191b3a]">Luxury Columnist</div>
                <div className="mt-0.5 text-[13px] text-[#77788f]">Publisher workspace</div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setNotice("Workspace guide opened")}
              className="hidden rounded-lg px-3 py-2 text-[14px] font-medium text-[#65667d] transition hover:bg-[#f6f5fa] hover:text-[#414bb3] sm:block"
            >
              Help center
            </button>
            <button
              type="button"
              aria-label="Open account menu"
              onClick={() => setNotice("Account menu opened")}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e4ed] bg-[#faf9fc] text-[13px] font-bold text-[#414bb3] hover:border-[#c9c9df]"
            >
              LC
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 pb-14 pt-8 sm:px-8 lg:px-10">
        <div className="vista-reveal mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[14px] font-medium text-[#77788f]">
              <span>Workspace</span><span className="text-[#b4b3c2]">/</span><span className="text-[#414bb3]">My activations</span>
            </div>
            <h1 className="text-[32px] font-semibold tracking-[-1.15px] text-[#191b3a] sm:text-[36px]" style={{ fontFamily: "'Poppins', sans-serif" }}>
              My activations
            </h1>
            <p className="mt-1.5 text-[16px] text-[#707187]">A clear view of what’s in motion — and what’s already live.</p>
          </div>
          <button
            type="button"
            onClick={() => { setActiveTab("all"); setSelectedMonth(null); setTopic("All topics"); setQuery(""); setNotice("Your activation view is up to date"); }}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#dedde9] bg-white px-4 text-[14px] font-semibold text-[#414bb3] shadow-sm transition hover:border-[#aeb3e5] hover:bg-[#f9f9ff]"
          >
            Refresh view
            <svg viewBox="0 0 18 18" aria-hidden="true" className="h-4 w-4" fill="none">
              <path d="M14.6 7A5.8 5.8 0 0 0 4.5 4.8L3.2 6.1M3.4 4.1v2.2h2.2M3.4 11a5.8 5.8 0 0 0 10.1 2.2l1.3-1.3m-.2 2v-2.2h-2.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {notice && (
          <div role="status" className="mb-4 flex items-center justify-between rounded-xl border border-[#d9dcef] bg-[#f0f1ff] px-4 py-3 text-[14px] font-medium text-[#414bb3]">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} className="ml-4 text-[20px] leading-none" aria-label="Dismiss message">×</button>
          </div>
        )}

        <section aria-label="Activation overview" className="vista-reveal mb-6 grid overflow-hidden rounded-[16px] border border-[#e9e8f0] bg-white vista-shadow sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "In progress", value: "02", detail: "1 due this week", color: "#6031a5", tint: "#f2edfc", mark: "●" },
            { label: "Published YTD", value: "06", detail: "Across 6 months", color: "#14633e", tint: "#e8f5ed", mark: "↗" },
            { label: "Unique hotels covered", value: "06", detail: "6 distinct partners", color: "#414bb3", tint: "#eef0ff", mark: "⌖" },
            { label: "Avg. turnaround", value: "18.4", suffix: "days", detail: "Assignment to live", color: "#98610a", tint: "#fff5df", mark: "◷" },
          ].map((metric, index) => (
            <div key={metric.label} className={`relative flex min-h-[116px] items-center gap-4 px-5 py-5 sm:px-6 ${index > 0 ? "border-t border-[#efedf4] sm:border-l sm:border-t-0" : ""}`}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] text-[19px] font-semibold" style={{ color: metric.color, backgroundColor: metric.tint }}>{metric.mark}</div>
              <div>
                <div className="text-[14px] font-medium text-[#77788f]">{metric.label}</div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-[29px] font-semibold leading-none tracking-[-1px] text-[#191b3a]" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{metric.value}</span>
                  {metric.suffix && <span className="text-[14px] font-medium text-[#77788f]">{metric.suffix}</span>}
                </div>
                <div className="mt-1.5 text-[14px] text-[#8b8b9d]">{metric.detail}</div>
              </div>
            </div>
          ))}
        </section>

        <section className="vista-reveal mb-7 grid gap-5 lg:grid-cols-[1.02fr_1.18fr]" style={{ animationDelay: "50ms" }}>
          <div className="rounded-[16px] border border-[#e9e8f0] bg-white p-5 vista-shadow sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-semibold tracking-[-.35px]" style={{ fontFamily: "'Poppins', sans-serif" }}>Publication cadence</h2>
                <p className="mt-1 text-[14px] text-[#77788f]">Articles published · Jul–Dec 2026</p>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-[#eff0ff] px-3 py-1.5 text-[14px] font-semibold text-[#414bb3]">
                <span className="h-2 w-2 rounded-full bg-[#414bb3]" /> 6 live
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-x-0 top-[18px] flex h-[110px] flex-col justify-between" aria-hidden="true">
                {[3, 2, 1, 0].map((line) => <div key={line} className="border-t border-dashed border-[#ecebf2]" />)}
              </div>
              <div className="relative grid h-[145px] grid-cols-6 items-end gap-2 px-1">
                {cadence.map((item, index) => {
                  const active = selectedMonth === item.month;
                  return (
                    <button
                      key={item.month}
                      type="button"
                      onClick={() => toggleMonth(item.month)}
                      aria-pressed={active}
                      aria-label={`Filter published articles for ${item.month} 2026, ${item.count} article`}
                      className="group flex h-full flex-col items-center justify-end gap-2 rounded-t-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#414bb3]"
                    >
                      <span className={`text-[14px] font-semibold transition-colors ${active ? "text-[#414bb3]" : "text-[#6e7089] group-hover:text-[#414bb3]"}`}>{item.count}</span>
                      <span className={`cadence-bar relative flex w-full max-w-[43px] items-start justify-center rounded-t-[7px] pt-2 text-[14px] font-semibold ${active ? "bg-[#414bb3] text-white" : index % 2 === 0 ? "bg-[#414bb3] text-white group-hover:bg-[#35429f]" : "bg-[#7b83db] text-white group-hover:bg-[#636dcc]"}`} style={{ height: `${42 + item.count * 22}px` }}>
                        {active && <span className="absolute inset-x-0 -top-1 h-1 rounded-full bg-[#14633e]" />}
                      </span>
                      <span className={`text-[14px] ${active ? "font-semibold text-[#414bb3]" : "text-[#77788f]"}`}>{item.month}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#efedf4] pt-3 text-[14px] text-[#77788f]">
              <span>Click a month to filter the ledger</span>
              {selectedMonth && <button type="button" onClick={() => setSelectedMonth(null)} className="font-semibold text-[#414bb3] hover:underline">Clear month</button>}
            </div>
          </div>

          <div className="rounded-[16px] border border-[#e9e8f0] bg-white p-5 vista-shadow sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-semibold tracking-[-.35px]" style={{ fontFamily: "'Poppins', sans-serif" }}>In progress</h2>
                  <span className="rounded-full bg-[#eee8ff] px-2.5 py-1 text-[13px] font-semibold text-[#6031a5]">2 awards</span>
                </div>
                <p className="mt-1 text-[14px] text-[#77788f]">Your next stories, at a glance.</p>
              </div>
              <button type="button" onClick={() => setActiveTab("progress")} className="text-[14px] font-semibold text-[#414bb3] hover:underline">View all</button>
            </div>
            <div className="space-y-3">
              {[
                { id: "award-1", hotel: "The Mercer House", topic: "A slower kind of Charleston", stage: "Draft in progress", due: "Due Oct 28", image: "/__mockup/images/publisher-workspace/dining.jpg", urgency: true, detail: "Your editorial draft is underway. Add the live article URL once it’s published." },
                { id: "award-2", hotel: "Ventana Big Sur", topic: "California’s wild coast", stage: "Assigned", due: "Due Nov 12", image: "/__mockup/images/publisher-workspace/adventure-forest.jpg", urgency: false, detail: "Assignment confirmed. Coordinate your visit and shape the story around the coastline." },
              ].map((work) => (
                <div key={work.id} className={`rounded-[12px] border p-3.5 transition ${work.urgency ? "border-[#f0dba9] bg-[#fffbf2]" : "border-[#e9e7f0] bg-[#fbfaff]"}`}>
                  <div className="flex gap-3">
                    <img src={work.image} alt="" className="h-[70px] w-[86px] shrink-0 rounded-[8px] object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate text-[15px] font-semibold text-[#252643]">{work.hotel}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[13px] font-medium ${work.urgency ? "bg-[#fff0d0] text-[#7d4d00]" : "bg-[#eee8ff] text-[#6031a5]"}`}>{work.stage}</span>
                      </div>
                      <p className="mt-1 truncate text-[14px] text-[#6d6e84]">{work.topic}</p>
                      <div className={`mt-2 text-[14px] font-semibold ${work.urgency ? "text-[#8a5b0b]" : "text-[#77788f]"}`}>{work.due}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedWork((current) => current === work.id ? null : work.id)}
                      aria-expanded={expandedWork === work.id}
                      aria-label={`${expandedWork === work.id ? "Hide" : "Show"} details for ${work.hotel}`}
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#76778c] hover:bg-white hover:text-[#414bb3]"
                    >
                      <ChevronDown />
                    </button>
                  </div>
                  {expandedWork === work.id && <p className="mt-3 border-t border-[#e9e5dd] pt-3 text-[14px] leading-5 text-[#6d6e84]">{work.detail}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="vista-reveal overflow-hidden rounded-[16px] border border-[#e9e8f0] bg-white vista-shadow" style={{ animationDelay: "100ms" }}>
          <div className="border-b border-[#eeedf3] px-5 pb-0 pt-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-[20px] font-semibold tracking-[-.45px]" style={{ fontFamily: "'Poppins', sans-serif" }}>Completed articles</h2>
                  <span className="rounded-full bg-[#e3f4eb] px-2.5 py-1 text-[13px] font-semibold text-[#14633e]">6 published</span>
                </div>
                <p className="mt-1.5 text-[14px] text-[#77788f]">Live stories, publication dates and award records in one place.</p>
              </div>
              <button
                type="button"
                onClick={() => { setQuery(""); setTopic("All topics"); setSelectedMonth(null); setActiveTab("published"); }}
                className="rounded-lg px-3 py-2 text-[14px] font-semibold text-[#414bb3] hover:bg-[#f5f5ff]"
              >
                Reset filters
              </button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1 border-b border-transparent">
                {[
                  { id: "all" as const, label: "All activations", count: 8 },
                  { id: "progress" as const, label: "In progress", count: 2 },
                  { id: "published" as const, label: "Published", count: 6 },
                ].map((tab) => (
                  <button
                    type="button"
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3 pb-3 text-[14px] font-semibold transition-colors ${activeTab === tab.id ? "text-[#414bb3]" : "text-[#77788f] hover:text-[#414bb3]"}`}
                  >
                    {tab.label}<span className={`ml-1.5 ${activeTab === tab.id ? "text-[#747bd1]" : "text-[#9999a9]"}`}>{tab.count}</span>
                    {activeTab === tab.id && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[#414bb3]" />}
                  </button>
                ))}
              </div>
              <div className="mb-2 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <label className="relative min-w-[225px] flex-1">
                  <span className="sr-only">Search completed articles</span>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#88899c]"><SearchIcon /></span>
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search hotel, market, topic…"
                    className="h-10 w-full rounded-[9px] border border-[#e4e3ec] bg-white pl-10 pr-3 text-[14px] text-[#252643] outline-none placeholder:text-[#9999a9] focus:border-[#858bda] focus:ring-2 focus:ring-[#414bb3]/10"
                  />
                </label>
                <label className="relative min-w-[165px]">
                  <span className="sr-only">Filter by topic</span>
                  <select
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    className="h-10 w-full appearance-none rounded-[9px] border border-[#e4e3ec] bg-white pl-3 pr-9 text-[14px] font-medium text-[#50516a] outline-none focus:border-[#858bda] focus:ring-2 focus:ring-[#414bb3]/10"
                  >
                    {topics.map((option) => <option key={option}>{option}</option>)}
                  </select>
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#77788f]"><ChevronDown /></span>
                </label>
              </div>
            </div>
          </div>

          {(selectedMonth || topic !== "All topics" || query) && (
            <div className="flex flex-wrap items-center gap-2 border-b border-[#efedf4] bg-[#fbfaff] px-5 py-3 sm:px-6">
              <span className="mr-1 text-[14px] text-[#77788f]">Showing:</span>
              {selectedMonth && <button type="button" onClick={() => setSelectedMonth(null)} className="inline-flex items-center gap-2 rounded-full bg-[#eff0ff] px-3 py-1 text-[14px] font-medium text-[#414bb3]">Published {selectedMonth} <span aria-hidden="true">×</span></button>}
              {topic !== "All topics" && <button type="button" onClick={() => setTopic("All topics")} className="inline-flex items-center gap-2 rounded-full bg-[#f1edf8] px-3 py-1 text-[14px] font-medium text-[#6031a5]">{topic} <span aria-hidden="true">×</span></button>}
              {query && <button type="button" onClick={() => setQuery("")} className="inline-flex items-center gap-2 rounded-full bg-[#f0f0f3] px-3 py-1 text-[14px] font-medium text-[#5d5e73]">“{query}” <span aria-hidden="true">×</span></button>}
            </div>
          )}

          {activeTab === "progress" ? (
            <div className="flex min-h-[210px] flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1ebfc] text-[20px] font-semibold text-[#6031a5]">02</div>
              <h3 className="text-[16px] font-semibold text-[#252643]">Two stories are in motion</h3>
              <p className="mt-1 max-w-md text-[14px] leading-6 text-[#77788f]">Your current awards are shown above. The completed ledger keeps published stories ready to verify.</p>
              <button type="button" onClick={() => setActiveTab("published")} className="mt-4 rounded-lg bg-[#414bb3] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#343f9f]">Browse published articles</button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#faf9fc] text-[13px] font-semibold uppercase tracking-[.07em] text-[#77788f]">
                    <th scope="col" className="px-6 py-3.5">Hotel &amp; topic</th>
                    <th scope="col" className="px-4 py-3.5">Market</th>
                    <th scope="col" className="px-4 py-3.5">Published</th>
                    <th scope="col" className="px-4 py-3.5">Live article</th>
                    <th scope="col" className="px-4 py-3.5">Record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efedf4]">
                  {filteredArticles.map((article) => (
                    <tr key={article.id} className="ledger-row hover:bg-[#fcfbff]">
                      <td className="px-6 py-4">
                        <div className="flex min-w-[265px] items-center gap-3">
                          <img src={article.image} alt="" className="h-[52px] w-[64px] shrink-0 rounded-[8px] object-cover" />
                          <div className="min-w-0">
                            <div className="truncate text-[15px] font-semibold text-[#252643]">{article.hotel}</div>
                            <div className="mt-1 truncate text-[14px] text-[#77788f]">{article.topic}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[14px] text-[#5f6077]">{article.market}</td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="text-[14px] font-medium text-[#34354f]">{article.published}</div>
                        <div className="mt-1 text-[14px] text-[#9090a1]">2026</div>
                      </td>
                      <td className="px-4 py-4">
                        <a href={article.url} target="_blank" rel="noreferrer" className="inline-flex max-w-[220px] items-center gap-1.5 text-[14px] font-semibold text-[#414bb3] hover:text-[#2c378f] hover:underline">
                          <span className="truncate">Read published article</span><ArrowUpRight />
                        </a>
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => setNotice(`Activation record ${article.record} opened`)}
                          className="rounded-md border border-[#e5e4ed] bg-white px-2.5 py-1.5 text-[14px] font-medium text-[#64657d] hover:border-[#c8c9e2] hover:text-[#414bb3]"
                        >
                          {article.record}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredArticles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-14">
                        <div className="mx-auto flex max-w-sm flex-col items-center text-center">
                          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f0f0f7] text-[#77788f]"><SearchIcon /></div>
                          <h3 className="text-[16px] font-semibold text-[#252643]">No published articles match</h3>
                          <p className="mt-1 text-[14px] leading-5 text-[#77788f]">Try another hotel, market or topic, or clear the filters to see the full archive.</p>
                          <button type="button" onClick={() => { setQuery(""); setTopic("All topics"); setSelectedMonth(null); }} className="mt-4 text-[14px] font-semibold text-[#414bb3] hover:underline">Clear all filters</button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efedf4] bg-[#fcfbfd] px-5 py-3.5 text-[14px] text-[#77788f] sm:px-6">
            <span>{activeTab === "progress" ? "2 active awards" : `Showing ${filteredArticles.length} of 6 published articles`}</span>
            <span className="font-medium">Archive updated Dec 14, 2026</span>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pt-5 text-[14px] text-[#89899a]">
          <span>Curacity VISTA · Publisher workspace</span>
          <span>Questions about an activation? <button type="button" onClick={() => setNotice("Support request started")} className="font-semibold text-[#414bb3] hover:underline">Contact publisher support</button></span>
        </footer>
      </main>
    </div>
  );
}
