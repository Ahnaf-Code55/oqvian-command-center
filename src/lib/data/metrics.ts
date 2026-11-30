import type { Integration, Kpi, TeamMember } from "@/lib/types";
import { daysAgo, hoursAgo, minutesAgo } from "@/lib/format";
import { seeded } from "@/lib/utils";

/* ------------------------------------------------------------------- kpis */
export const kpis: Kpi[] = [
  { key: "leads", label: "Leads generated", labelBn: "উৎপন্ন লিড", value: 268, format: "number", delta: 12.6, source: "measured", hint: "CRM records created from any channel" },
  { key: "qualified", label: "Qualified leads", labelBn: "যোগ্য লিড", value: 142, format: "number", delta: 8.4, source: "measured", hint: "Scored ≥ 70 by the qualification rubric" },
  { key: "conversations", label: "Conversations", labelBn: "কথোপকথন", value: 1284, format: "number", delta: 18.2, source: "measured", hint: "Unique threads across all connected channels" },
  { key: "calls", label: "Calls handled", labelBn: "পরিচালিত কল", value: 186, format: "number", delta: 9.1, source: "measured", hint: "Answered inbound + completed outbound" },
  { key: "appointments", label: "Appointments booked", labelBn: "বুক করা অ্যাপয়েন্টমেন্ট", value: 61, format: "number", delta: 15.5, source: "measured", hint: "Confirmed calendar events" },
  { key: "published", label: "Content published", labelBn: "প্রকাশিত কনটেন্ট", value: 34, format: "number", delta: 6.3, source: "measured", hint: "Posts with a Meta post ID" },
  { key: "engagement", label: "Engagement rate", labelBn: "এনগেজমেন্ট হার", value: 6.8, format: "percent", delta: 0.9, source: "measured", hint: "Interactions ÷ reach, last 30 days" },
  { key: "conversions", label: "Estimated conversions", labelBn: "আনুমানিক কনভার্সন", value: 23, format: "number", delta: 4.5, source: "estimated", hint: "Won deals attributed by first-touch model" },
  { key: "spend", label: "Advertising spend", labelBn: "বিজ্ঞাপন ব্যয়", value: 326_480, format: "bdt", delta: 11.2, source: "measured", hint: "Amount spent per the Meta ad account" },
  { key: "revenue", label: "Attributed revenue", labelBn: "অ্যাট্রিবিউটেড রাজস্ব", value: 1_842_000, format: "bdt", delta: 14.8, source: "estimated", hint: "Closed-won value assigned by attribution model" },
  { key: "roas", label: "Return on ad spend", labelBn: "বিজ্ঞাপন রিটার্ন", value: 3.86, format: "percent", delta: 0.4, source: "estimated", hint: "Ad-attributed revenue ÷ ad spend" },
  { key: "response", label: "First response time", labelBn: "প্রথম প্রতিক্রিয়া", value: 42, format: "duration", delta: -12.4, source: "measured", hint: "Median across AI-handled conversations" },
];

export const todayStats = {
  conversations: 42,
  leads: 18,
  qualified: 11,
  appointments: 5,
  postsPublished: 3,
  calls: 18,
  revenueTodayBdt: 126_000,
  activeAgents: 11,
  waitingApproval: 5,
  needsAttention: 3,
};

/* ------------------------------------------------------------ time series */
export interface DayPoint {
  date: string;
  label: string;
  leads: number;
  qualified: number;
  conversations: number;
  calls: number;
  spend: number;
  revenue: number;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DHAKA_OFFSET_MS = 6 * 3_600_000;
const dailySeriesCache = new Map<number, DayPoint[]>();

function formatDhakaDayLabel(ms: number) {
  const d = new Date(ms + DHAKA_OFFSET_MS);
  const dd = d.getUTCDate();
  return `${dd < 10 ? "0" : ""}${dd} ${SHORT_MONTHS[d.getUTCMonth()]}`;
}

export function buildDailySeries(days = 30): DayPoint[] {
  const cached = dailySeriesCache.get(days);
  if (cached) return cached;
  const rnd = seeded(20261110);
  const baseTime = Date.now();
  const out = Array.from({ length: days }, (_, index) => {
    const ts = baseTime - (days - 1 - index) * 86_400_000;
    const date = new Date(ts);
    const weekday = date.getDay(); // 0 Sun … 6 Sat
    const weekendBoost = weekday === 5 || weekday === 6 ? 1.18 : weekday === 1 ? 1.06 : 0.94;
    const wave = 0.82 + 0.28 * Math.sin((index / days) * Math.PI * 2.4);
    const leads = Math.max(3, Math.round((7 + rnd() * 6) * weekendBoost * wave));
    const qualified = Math.max(1, Math.round(leads * (0.46 + rnd() * 0.16)));
    const conversations = Math.round(leads * (4.1 + rnd() * 1.7));
    const calls = Math.round(3 + rnd() * 5);
    const spend = Math.round((8_400 + rnd() * 4_200) * weekendBoost);
    const revenue = Math.round(qualified * (52_000 + rnd() * 46_000));
    return {
      date: date.toISOString(),
      label: formatDhakaDayLabel(ts),
      leads,
      qualified,
      conversations,
      calls,
      spend,
      revenue,
    };
  });
  dailySeriesCache.set(days, out);
  return out;
}

export const dailySeries = buildDailySeries(30);

export const monthlySeries = [
  { month: "Dec 25", leads: 168, revenue: 940_000, spend: 214_000, conversations: 812 },
  { month: "Jan 26", leads: 182, revenue: 1_020_000, spend: 228_000, conversations: 884 },
  { month: "Feb 26", leads: 196, revenue: 1_180_000, spend: 246_000, conversations: 948 },
  { month: "Mar 26", leads: 214, revenue: 1_240_000, spend: 268_000, conversations: 1_012 },
  { month: "Apr 26", leads: 188, revenue: 1_060_000, spend: 252_000, conversations: 902 },
  { month: "May 26", leads: 206, revenue: 1_120_000, spend: 264_000, conversations: 976 },
  { month: "Jun 26", leads: 228, revenue: 1_320_000, spend: 286_000, conversations: 1_064 },
  { month: "Jul 26", leads: 246, revenue: 1_412_000, spend: 302_000, conversations: 1_124 },
  { month: "Aug 26", leads: 232, revenue: 1_288_000, spend: 296_000, conversations: 1_086 },
  { month: "Sep 26", leads: 254, revenue: 1_486_000, spend: 312_000, conversations: 1_168 },
  { month: "Oct 26", leads: 262, revenue: 1_604_000, spend: 318_000, conversations: 1_212 },
  { month: "Nov 26", leads: 268, revenue: 1_842_000, spend: 326_480, conversations: 1_284 },
];

/* ----------------------------------------------------------------- funnel */
export const funnel = [
  { stage: "Impressions", value: 4_286_000, note: "Meta ad account + organic reach" },
  { stage: "Reach", value: 2_406_000, note: "Unique accounts" },
  { stage: "Clicks / opens", value: 64_820, note: "Link clicks + profile opens" },
  { stage: "Conversations", value: 1_284, note: "Threads with a real reply" },
  { stage: "Leads captured", value: 268, note: "Consent-safe CRM records" },
  { stage: "Qualified", value: 142, note: "Score ≥ 70" },
  { stage: "Consultations", value: 61, note: "Confirmed appointments" },
  { stage: "Proposals sent", value: 34, note: "Priced proposal issued" },
  { stage: "Won", value: 23, note: "Signed contract" },
];

export const channelMix = [
  { channel: "Messenger", value: 46, count: 591, color: "var(--chart-1)" },
  { channel: "WhatsApp", value: 21, count: 270, color: "var(--chart-3)" },
  { channel: "Instagram DMs", value: 14, count: 180, color: "var(--chart-2)" },
  { channel: "Phone", value: 12, count: 154, color: "var(--chart-4)" },
  { channel: "Web chat", value: 7, count: 89, color: "var(--chart-5)" },
];

export const revenueBySource = [
  { name: "Meta ads", value: 1_260_000, share: 68.4 },
  { name: "Organic social", value: 340_000, share: 18.5 },
  { name: "Referral", value: 162_000, share: 8.8 },
  { name: "Direct / repeat", value: 80_000, share: 4.3 },
];

export const agentActivityByHour = Array.from({ length: 24 }, (_, hour) => {
  const rnd = seeded(hour * 977 + 5);
  const workday = hour >= 9 && hour <= 21 ? 1 : 0.18;
  return {
    hour: `${String(hour).padStart(2, "0")}:00`,
    tasks: Math.round((6 + rnd() * 18) * workday),
    conversations: Math.round((2 + rnd() * 9) * workday),
  };
});

export const departmentLoad = [
  { dept: "Marketing", tasks: 412, hours: 38.4, agents: 9 },
  { dept: "Community", tasks: 386, hours: 44.2, agents: 4 },
  { dept: "Support", tasks: 512, hours: 61.8, agents: 4 },
  { dept: "Voice", tasks: 186, hours: 24.6, agents: 5 },
  { dept: "Sales", tasks: 344, hours: 32.1, agents: 5 },
  { dept: "Advertising", tasks: 128, hours: 12.8, agents: 3 },
  { dept: "Consultancy", tasks: 96, hours: 14.2, agents: 4 },
];

/* ---------------------------------------------------------- intelligence */
export const businessInsights = [
  {
    id: "BI-1",
    title: "Response speed is the strongest conversion lever this month",
    body:
      "Conversations answered under 60 seconds convert to qualified leads at 31.2%, versus 14.8% when the first reply takes longer than 5 minutes. AI handles 86.4% of threads, so the remaining gap sits in the 6 threads that waited for a human.",
    confidence: 0.91,
    source: "measured" as const,
    metric: "31.2% vs 14.8% qualification rate",
    action: "Reduce the human-review threshold for pricing questions from 0.75 to 0.70.",
  },
  {
    id: "BI-2",
    title: "Chattogram is the fastest-growing demand pocket",
    body:
      "Chattogram enquiries grew 38% month over month after the studio announcement, at 22% lower cost per lead than Dhaka. Capacity is the constraint: only one design team covers the region.",
    confidence: 0.84,
    source: "measured" as const,
    metric: "+38% MoM · ৳1,019 CPL",
    action: "Hold the awareness budget and add a second consultation day in Agrabad.",
  },
  {
    id: "BI-3",
    title: "Proposal-to-close drops when a 3D walkthrough is missing",
    body:
      "Deals with a 3D walkthrough before proposal close at 41%; deals without close at 18%. The walkthrough adds roughly 3 days to the cycle but almost doubles close rate.",
    confidence: 0.78,
    source: "estimated" as const,
    metric: "41% vs 18% close rate",
    action: "Make the 3D walkthrough mandatory before any proposal above ৳15L.",
  },
  {
    id: "BI-4",
    title: "Weekend evening posts outperform weekday mornings by 2.4×",
    body:
      "Instagram reach on Thursday–Saturday posts between 8–10 pm is 2.4× the weekday 11 am slot. The publishing queue still has three weekday-morning posts scheduled.",
    confidence: 0.88,
    source: "measured" as const,
    metric: "2.4× reach",
    action: "Move the 14 and 16 November posts to 20:00 BST.",
  },
];

export const consultantPrompts = [
  "How can I increase customer acquisition in Chattogram?",
  "Which campaigns are performing poorly, and why?",
  "Why did lead conversions decrease this week?",
  "What should our next marketing strategy be?",
  "Prepare a monthly business report for November.",
  "Which customer segment should we prioritise?",
];

export const consultantAnswers: Record<string, {
  headline: string;
  confidence: number;
  dataNote: string;
  sections: { title: string; body: string; refs?: string[] }[];
  assumptions: string[];
}> = {
  "How can I increase customer acquisition in Chattogram?": {
    headline:
      "Chattogram is your cheapest qualified lead source right now. The constraint is consultation capacity, not demand.",
    confidence: 0.84,
    dataNote:
      "Based on 31 Chattogram leads, 8 consultations and 3 wins in the last 30 days. Spend data is measured; attribution is estimated.",
    sections: [
      {
        title: "What the data shows",
        body:
          "Cost per messaging lead in Chattogram is ৳1,019 versus ৳3,410 for Dhaka. Qualification rate is 41% versus 34% in Dhaka. The studio opening post was the single best-performing organic post of the quarter (reach 31,260).",
        refs: ["CMP-904", "CT-2202", "channelMix"],
      },
      {
        title: "Where it breaks",
        body:
          "Only 8 of 31 leads reached a consultation. The Agrabad studio has one design team and two consultation slots per week; both were full by 5 November.",
        refs: ["sales/appointments"],
      },
      {
        title: "Recommended moves",
        body:
          "1) Add a second consultation day in Agrabad (Saturday) — expected +6 consultations/month at near-zero media cost. 2) Keep CMP-904 at ৳700/day; CPML is already 38% under target. 3) Publish two project-local case studies before the end of November to build local proof.",
        refs: ["CMP-904", "Workflow WF-103"],
      },
    ],
    assumptions: [
      "Assumes the second design team can travel to Chattogram weekly.",
      "Revenue attribution uses a first-touch model; a last-touch model would shift 12% of value to retargeting.",
    ],
  },
  "Which campaigns are performing poorly, and why?": {
    headline:
      "Two campaigns are underperforming: CMP-906 (paused) and CMP-902 (creative fatigue). One is a structural problem, one is fixable this week.",
    confidence: 0.89,
    dataNote:
      "30-day Meta insights plus CRM outcome matching for 226 ad-attributed leads. Spend and clicks are measured; revenue attribution is estimated.",
    sections: [
      {
        title: "CMP-906 — Wardrobe season (paused)",
        body:
          "Traffic objective attracted browsers. 22 leads, 1 conversion, CPL ৳1,008 but cost per conversion ৳22,180 — 2.4× the account average. Already paused; do not restart without changing the objective to Leads.",
        refs: ["CMP-906"],
      },
      {
        title: "CMP-902 — Kitchen retargeting",
        body:
          "Frequency reached 4.8 on 4 November. CTR fell from 2.4% to 1.6% while CPM rose 18%. The audience is exhausted, not the offer. Two refreshed creatives are already approved and waiting in the publishing queue.",
        refs: ["CMP-902", "CT-2204"],
      },
      {
        title: "What is working",
        body:
          "CMP-901 converts at ৳2,084 per lead (39% under account average) and CMP-904 at ৳1,019. Both have headroom: frequency under 2.5 and no audience saturation signal.",
        refs: ["CMP-901", "CMP-904"],
      },
    ],
    assumptions: ["Assumes the CRM close data is complete; 3 deals have no source record."],
  },
  "Why did lead conversions decrease this week?": {
    headline:
      "Conversions fell 18% week over week, but it is not a demand problem — it is a response-time regression on 6 conversations.",
    confidence: 0.76,
    dataNote:
      "Week-over-week comparison, 3–9 November vs 27 October–2 November. Conversation timing is measured; conversion attribution is estimated.",
    sections: [
      {
        title: "The signal",
        body:
          "Qualified leads were flat (+2%) and conversations grew 6%, but won deals fell from 7 to 5. The six conversations handled by a human this week had a median first response of 4h 12m, versus 42 seconds for AI-handled threads.",
        refs: ["inbox", "kpi.response"],
      },
      {
        title: "Root cause",
        body:
          "Three of the six were pricing questions that fell below the 0.75 AI confidence threshold on 6 November, after the Bangla price list was re-indexed. The new version split the ‘design-only’ price into a separate section the retriever did not surface.",
        refs: ["KB-02", "AP-4392"],
      },
      {
        title: "Fix",
        body:
          "Re-chunk the Bangla price list with explicit design-only headings, and lower the threshold to 0.70 for pricing questions with a required citation. Expected recovery within 48 hours of re-indexing.",
        refs: ["KB-02", "WF-101"],
      },
    ],
    assumptions: [
      "Assumes no large deal slipped outside the 7-day window; one ৳46L deal closed on 9 November and is counted in this week.",
    ],
  },
  "What should our next marketing strategy be?": {
    headline:
      "Shift from broad reach to proof-led demand capture: fewer, better posts with local project evidence, and a tighter retargeting loop.",
    confidence: 0.81,
    dataNote:
      "Built from 12 months of channel performance, 34 published posts and 268 leads. Strategy confidence is an estimate, not a measurement.",
    sections: [
      {
        title: "Positioning",
        body:
          "Lead with process transparency and local material sourcing. The two best-performing posts of the quarter were both process/trust content, not discount offers. The rejected discount post confirms the mismatch.",
        refs: ["CT-2203", "CT-2219"],
      },
      {
        title: "Channel plan (Dec–Feb)",
        body:
          "Facebook for lead generation (68% of attributed revenue), Instagram for proof and portfolio, WhatsApp for follow-up and reminders. Keep phone as a service channel, not a sales channel, until outbound compliance is resolved.",
        refs: ["revenueBySource", "voiceStats"],
      },
      {
        title: "Budget",
        body:
          "Hold total spend at ৳3.2–3.4L/month. Move ৳400/day from paused CMP-906 and ৳250/day from the planned Reels test into CMP-901 and CMP-904. Projected +9 to +14 qualified leads per month at equal spend.",
        refs: ["CMP-901", "CMP-906"],
      },
    ],
    assumptions: [
      "Assumes no change in Meta auction costs; a 15% CPM increase would reduce the projected lead lift by roughly a third.",
    ],
  },
  "Prepare a monthly business report for November.": {
    headline:
      "November to date: ৳18.42L attributed revenue on ৳3.26L ad spend, 268 leads, 23 wins and 86.4% of conversations fully handled by AI.",
    confidence: 0.93,
    dataNote:
      "Period 12 October – 10 November 2026. Spend, leads, calls and appointments are measured. Revenue attribution and conversion estimates are modelled.",
    sections: [
      {
        title: "Commercial summary",
        body:
          "Revenue ৳18,42,000 (+14.8% MoM). Ad spend ৳3,26,480 (+11.2%). Blended ad-attributed ROAS 3.86×. Average deal value ৳8.0L, up from ৳7.1L. Two deals above ৳30L account for 46% of revenue.",
      },
      {
        title: "Demand and conversion",
        body:
          "268 leads (+12.6%), 142 qualified (+8.4%), 61 consultations (+15.5%), 23 wins (+4.5%). Funnel leakage is concentrated between proposal and negotiation: 34 proposals produced 23 wins, but 6 of the 11 losses cited timeline uncertainty.",
      },
      {
        title: "Operations",
        body:
          "1,284 conversations (+18.2%), median first response 42s, CSAT 4.7/5. 186 calls handled with 22.2% booking rate. 34 posts published at 6.8% engagement. 3 workflows active, 1 failing on an expired Meta token.",
      },
      {
        title: "Risks",
        body:
          "Monthly ad spend is at 81% of cap with 20 days left (projected ৳41,000 overspend if unchanged). Outbound calling remains disabled pending provider verification. One complaint cluster around delivery delays needs a public response.",
      },
    ],
    assumptions: [
      "Revenue attribution is modelled, not invoiced-matched; 3 deals have no first-touch source.",
      "Month-to-date figures assume the Meta account sync at 08:40 BST is complete.",
    ],
  },
  "Which customer segment should we prioritise?": {
    headline:
      "Prioritise ‘handover’ buyers: ৳15–35L projects with a fixed move-in date. They close 2.1× faster and refer more.",
    confidence: 0.79,
    dataNote:
      "Based on 14 customer profiles and 23 closed deals. Segment sizing is estimated from CRM tags.",
    sections: [
      {
        title: "Segment economics",
        body:
          "Handover buyers average ৳24L per project, close in 31 days and refer 0.6 new leads each. ‘Design-only’ enquiries average ৳6.8L, close in 54 days and refer 0.1.",
      },
      {
        title: "Why they convert",
        body:
          "A hard move-in date creates urgency and reduces scope creep. Conversations with a stated deadline qualify at 47% versus 29% without one.",
      },
      {
        title: "Action",
        body:
          "Add a move-in date question to the Messenger qualification flow and to the inbound call script. Target handover clusters in Bashundhara, Uttara and Banani DOHS for December.",
      },
    ],
    assumptions: ["Segment sizes are estimated from tags, not from a complete CRM field."],
  },
};

/* ------------------------------------------------------------ competitors */
export const competitors = [
  {
    name: "Studio Dhaka",
    positioning: "Premium, architect-led",
    followers: 62_400,
    postsPerWeek: 4,
    avgEngagement: 4.8,
    priceSignal: "৳2,800–3,600 / sqft",
    threat: "high" as const,
    note: "Publishing weekly project films; strong Instagram presence in Gulshan and Baridhara.",
    lastMove: "Launched a 3D walkthrough offer on 4 November.",
  },
  {
    name: "Interior Bay",
    positioning: "Value modular kitchen",
    followers: 41_200,
    postsPerWeek: 6,
    avgEngagement: 3.9,
    priceSignal: "৳1,600–2,100 / sqft",
    threat: "medium" as const,
    note: "Aggressive discount framing; strong in Uttara and Mirpur.",
    lastMove: "15% off kitchen packages until 20 November.",
  },
  {
    name: "Nest & Co.",
    positioning: "Boutique residential",
    followers: 28_600,
    postsPerWeek: 3,
    avgEngagement: 6.2,
    priceSignal: "৳2,400–3,000 / sqft",
    threat: "medium" as const,
    note: "Highest engagement rate in the set; founder-led video content.",
    lastMove: "Started a client-story series with named families.",
  },
  {
    name: "BuildRight Interiors",
    positioning: "Commercial fit-out",
    followers: 19_800,
    postsPerWeek: 2,
    avgEngagement: 2.4,
    priceSignal: "৳1,900–2,600 / sqft",
    threat: "low" as const,
    note: "Strong B2B referral network, weak organic presence.",
    lastMove: "Won a 12,000 sqft office project in Gulshan.",
  },
  {
    name: "Chattogram Home Studio",
    positioning: "Regional challenger",
    followers: 14_200,
    postsPerWeek: 5,
    avgEngagement: 5.4,
    priceSignal: "৳1,800–2,300 / sqft",
    threat: "high" as const,
    note: "Direct competitor for the new Agrabad studio; strong local proof.",
    lastMove: "Opened a second showroom in Khulshi.",
  },
];

/* ------------------------------------------------------------------ team */
export const teamSeed: TeamMember[] = [
  { id: "TM-1", name: "Arif Rahman Chowdhury", email: "arif@rongdhonu.com.bd", role: "Owner", status: "active", lastActiveAt: hoursAgo(1), mfa: true, access: ["All modules", "Billing", "Security"] },
  { id: "TM-2", name: "Nusrat Jahan", email: "nusrat@rongdhonu.com.bd", role: "Marketing Lead", status: "active", lastActiveAt: hoursAgo(2), mfa: true, access: ["Marketing", "Content approvals", "Analytics"] },
  { id: "TM-3", name: "Tanvir Ahmed", email: "tanvir@rongdhonu.com.bd", role: "Sales Lead", status: "active", lastActiveAt: hoursAgo(4), mfa: false, access: ["CRM", "Sales pipeline", "Inbox"] },
  { id: "TM-4", name: "Nabila Karim", email: "nabila@rongdhonu.com.bd", role: "Support Lead", status: "active", lastActiveAt: minutesAgo(18), mfa: true, access: ["Inbox", "Escalations", "Knowledge base"] },
  { id: "TM-5", name: "Sabbir Hossain", email: "sabbir@rongdhonu.com.bd", role: "Manager", status: "active", lastActiveAt: daysAgo(1, 16), mfa: false, access: ["Overview", "Agents", "Analytics"] },
  { id: "TM-6", name: "Rumana Haque", email: "rumana@rongdhonu.com.bd", role: "Viewer", status: "invited", lastActiveAt: daysAgo(3), mfa: false, access: ["Analytics (read)"] },
];

/* ---------------------------------------------------------- integrations */
export const integrationsSeed: Integration[] = [
  {
    id: "meta-pages",
    provider: "Meta — Facebook Pages",
    category: "social",
    status: "demo",
    account: "Rongdhonu Interiors",
    scopes: ["pages_manage_posts", "pages_read_engagement", "pages_messaging"],
    lastSyncAt: hoursAgo(1),
    note: "Publishing and comment management. Demo workspace: no live posts are sent.",
    docsUrl: "https://developers.facebook.com/docs/pages-api",
    requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_PAGE_ACCESS_TOKEN"],
  },
  {
    id: "meta-graph",
    provider: "Meta — Marketing API",
    category: "ads",
    status: "error",
    account: "act_772819304",
    scopes: ["ads_read", "ads_management"],
    lastSyncAt: hoursAgo(6),
    note: "Access token expired at 08:41 BST. Campaign insights cannot refresh until reconnected.",
    docsUrl: "https://developers.facebook.com/docs/marketing-apis",
    requiredEnv: ["META_AD_ACCOUNT_ID", "META_PAGE_ACCESS_TOKEN"],
  },
  {
    id: "whatsapp",
    provider: "WhatsApp Business Cloud API",
    category: "messaging",
    status: "not_configured",
    scopes: [],
    note: "Requires a verified Meta Business account and an approved phone number. Bangladeshi numbers need verification with Meta.",
    docsUrl: "https://developers.facebook.com/docs/whatsapp/cloud-api",
    requiredEnv: ["WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_ACCESS_TOKEN"],
  },
  {
    id: "telephony",
    provider: "Telephony provider",
    category: "voice",
    status: "not_configured",
    scopes: [],
    note: "No provider selected. Bangladeshi local numbers and Bangla TTS must be confirmed with the provider before enabling calls.",
    docsUrl: "",
    requiredEnv: ["TELEPHONY_PROVIDER", "TELEPHONY_AUTH_TOKEN", "TELEPHONY_FROM_NUMBER"],
  },
  {
    id: "llm",
    provider: "LLM provider",
    category: "ai",
    status: "not_configured",
    scopes: [],
    note: "Shared model gateway. Without a key the platform stays in demo mode and no agent produces live output.",
    docsUrl: "",
    requiredEnv: ["LLM_PROVIDER", "LLM_API_KEY"],
  },
  {
    id: "n8n",
    provider: "n8n automation",
    category: "automation",
    status: "not_configured",
    scopes: [],
    note: "Optional external workflow runner for long-running or non-AI steps.",
    docsUrl: "https://docs.n8n.io",
    requiredEnv: ["N8N_BASE_URL", "N8N_API_KEY"],
  },
  {
    id: "email",
    provider: "Email (SMTP)",
    category: "email",
    status: "demo",
    account: "notifications@rongdhonu.com.bd",
    scopes: [],
    lastSyncAt: hoursAgo(3),
    note: "Owner notifications and lead alerts. Demo mode logs to the outbox only.",
    docsUrl: "",
    requiredEnv: ["SMTP_URL"],
  },
  {
    id: "bkash",
    provider: "bKash Business (payments)",
    category: "payments",
    status: "not_configured",
    scopes: [],
    note: "Used for platform subscription billing only. Customer refunds are never automated.",
    docsUrl: "",
    requiredEnv: ["BKASH_APP_KEY", "BKASH_APP_SECRET", "BKASH_USERNAME", "BKASH_PASSWORD"],
  },
];

/* ----------------------------------------------------------------- usage */
export const usageMonths = [
  { month: "Jun 26", llm: 124_000, voice: 38_400, messages: 8_200, ads: 0 },
  { month: "Jul 26", llm: 148_000, voice: 46_800, messages: 9_100, ads: 0 },
  { month: "Aug 26", llm: 136_000, voice: 42_100, messages: 8_600, ads: 0 },
  { month: "Sep 26", llm: 162_000, voice: 51_600, messages: 9_800, ads: 0 },
  { month: "Oct 26", llm: 184_000, voice: 58_200, messages: 10_400, ads: 0 },
  { month: "Nov 26", llm: 96_400, voice: 31_800, messages: 6_200, ads: 0 },
];

export const billing = {
  plan: "Scale",
  priceBdt: 42_000,
  cycle: "Monthly · renews 01 Dec 2026",
  seats: { used: 5, included: 10 },
  agents: { used: 34, included: 40 },
  usage: [
    { label: "LLM tokens", used: 2_840_000, included: 5_000_000, unit: "tokens", costBdt: 12_400 },
    { label: "Voice minutes", used: 486, included: 1_000, unit: "min", costBdt: 9_800 },
    { label: "Messaging conversations", used: 1_284, included: 2_500, unit: "conv", costBdt: 6_200 },
    { label: "Knowledge storage", used: 1.8, included: 10, unit: "GB", costBdt: 0 },
  ],
  invoices: [
    { id: "INV-2026-011", date: daysAgo(5), amountBdt: 42_000, status: "Paid", method: "bKash Business" },
    { id: "INV-2026-010", date: daysAgo(35), amountBdt: 42_000, status: "Paid", method: "bKash Business" },
    { id: "INV-2026-009", date: daysAgo(65), amountBdt: 42_000, status: "Paid", method: "Bank transfer" },
    { id: "INV-2026-008", date: daysAgo(95), amountBdt: 36_000, status: "Paid", method: "Bank transfer" },
  ],
};

/* ------------------------------------------------------------ audit logs */
export const auditLog = [
  { id: "AL-901", actor: "Arif Rahman Chowdhury", actorType: "user", action: "approved_content", resource: "CT-2203", at: hoursAgo(19), ip: "103.68.14.22" },
  { id: "AL-902", actor: "Campaign Optimization Agent", actorType: "agent", action: "requested_budget_change", resource: "CMP-901", at: hoursAgo(3), ip: "internal" },
  { id: "AL-903", actor: "Nabila Karim", actorType: "user", action: "took_over_conversation", resource: "CV-8842", at: hoursAgo(2), ip: "103.68.14.51" },
  { id: "AL-904", actor: "Social Media Publisher", actorType: "agent", action: "scheduled_post", resource: "CT-2204", at: hoursAgo(4), ip: "internal" },
  { id: "AL-905", actor: "Arif Rahman Chowdhury", actorType: "user", action: "connected_integration", resource: "meta-pages", at: daysAgo(1, 11), ip: "103.68.14.22" },
  { id: "AL-906", actor: "System", actorType: "system", action: "rotated_api_token", resource: "meta-graph", at: daysAgo(1, 9), ip: "internal" },
  { id: "AL-907", actor: "Tanvir Ahmed", actorType: "user", action: "exported_contacts", resource: "crm/contacts (128 rows)", at: daysAgo(2, 15), ip: "103.68.14.77" },
  { id: "AL-908", actor: "Outbound Calling Agent", actorType: "agent", action: "blocked_action", resource: "outbound call · provider unverified", at: daysAgo(1, 16), ip: "internal" },
];

/* --------------------------------------------------------- onboarding */
export const onboardingSteps = [
  { id: 1, title: "Business profile", description: "Legal name, industry, service areas and brand basics.", done: true },
  { id: 2, title: "Locale & currency", description: "Bangla/English, BDT and Asia/Dhaka timezone.", done: true },
  { id: 3, title: "Knowledge base", description: "Upload services, pricing, policies and FAQs.", done: true },
  { id: 4, title: "Connect channels", description: "Facebook Page, Instagram, WhatsApp and telephony.", done: false },
  { id: 5, title: "Choose your workforce", description: "Enable departments and set autonomy per function.", done: false },
  { id: 6, title: "Guardrails", description: "Spend caps, approval rules and escalation policy.", done: false },
  { id: 7, title: "Invite your team", description: "Add managers and set role-based access.", done: false },
];
