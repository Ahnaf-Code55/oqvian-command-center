import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Banknote,
  ChartColumn,
  Bell,
  BookOpen,
  Bot,
  BrainCircuit,
  Building,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  SquareCheck,
  Clock,
  ContactRound,
  CreditCard,
  FlaskConical,
  Gauge,
  GitBranch,
  Globe,
  LifeBuoy,
  Headphones,
  ClockArrowDown,
  Inbox,
  Kanban,
  Layers,
  LayoutDashboard,
  ChartLine,
  ListChecks,
  Lock,
  Megaphone,
  MessagesSquare,
  Network,
  ChartPie,
  Plug,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  Workflow,
} from "lucide-react";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
  badge?: "pending" | "live" | number;
}

export interface NavSection {
  labelKey: string;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    labelKey: "section.overview",
    items: [
      { href: "/command-center", labelKey: "nav.commandCenter", icon: LayoutDashboard },
      { href: "/overview", labelKey: "nav.businessOverview", icon: Building },
      { href: "/activity", labelKey: "nav.activity", icon: Activity, badge: "live" },
    ],
  },
  {
    labelKey: "section.workforce",
    items: [
      { href: "/intelligence", labelKey: "nav.headquarters", icon: Sparkles },
      { href: "/agents", labelKey: "nav.agents", icon: Bot },
      { href: "/agents/departments", labelKey: "nav.departments", icon: Layers },
      { href: "/agents/performance", labelKey: "nav.agentPerformance", icon: Gauge },
      { href: "/agents/memory", labelKey: "nav.agentMemory", icon: BrainCircuit },
      { href: "/agents/permissions", labelKey: "nav.agentPermissions", icon: ShieldCheck },
    ],
  },
  {
    labelKey: "section.marketing",
    items: [
      { href: "/marketing", labelKey: "nav.marketing", icon: Megaphone },
      { href: "/marketing/content-studio", labelKey: "nav.contentStudio", icon: Sparkles },
      { href: "/marketing/calendar", labelKey: "nav.contentCalendar", icon: CalendarDays },
      { href: "/marketing/accounts", labelKey: "nav.socialAccounts", icon: Share2 },
      { href: "/marketing/queue", labelKey: "nav.publishingQueue", icon: Send, badge: "pending" },
      { href: "/marketing/audience", labelKey: "nav.audience", icon: Users },
      { href: "/marketing/community", labelKey: "nav.community", icon: MessagesSquare },
    ],
  },
  {
    labelKey: "section.customerOps",
    items: [
      { href: "/inbox", labelKey: "nav.inbox", icon: Inbox, badge: 6 },
      { href: "/inbox/messenger", labelKey: "nav.messenger", icon: MessagesSquare },
      { href: "/inbox/whatsapp", labelKey: "nav.whatsapp", icon: Headphones },
      { href: "/voice", labelKey: "nav.voice", icon: Headphones },
      { href: "/voice/history", labelKey: "nav.callHistory", icon: Clock },
      { href: "/inbox/support", labelKey: "nav.support", icon: LifeBuoy },
      { href: "/inbox/escalations", labelKey: "nav.escalations", icon: Lock, badge: 3 },
    ],
  },
  {
    labelKey: "section.sales",
    items: [
      { href: "/sales", labelKey: "nav.sales", icon: TrendingUp },
      { href: "/sales/leads", labelKey: "nav.leadGeneration", icon: Target },
      { href: "/sales/qualification", labelKey: "nav.leadQualification", icon: Gauge },
      { href: "/sales/pipeline", labelKey: "nav.pipeline", icon: Kanban },
      { href: "/sales/follow-up", labelKey: "nav.followUp", icon: GitBranch },
      { href: "/sales/appointments", labelKey: "nav.appointments", icon: CalendarCheck },
      { href: "/sales/analytics", labelKey: "nav.conversion", icon: ChartLine },
    ],
  },
  {
    labelKey: "section.advertising",
    items: [
      { href: "/ads", labelKey: "nav.facebookAds", icon: Megaphone },
      { href: "/ads/campaigns", labelKey: "nav.campaigns", icon: ListChecks },
      { href: "/ads/analytics", labelKey: "nav.campaignAnalytics", icon: ChartColumn },
      { href: "/ads/budget", labelKey: "nav.budget", icon: Wallet },
      { href: "/ads/optimization", labelKey: "nav.optimization", icon: Sparkles, badge: 4 },
    ],
  },
  {
    labelKey: "section.crm",
    items: [
      { href: "/crm", labelKey: "nav.crm", icon: ContactRound },
      { href: "/crm/contacts", labelKey: "nav.contacts", icon: Users },
      { href: "/crm/profiles", labelKey: "nav.profiles", icon: UserRound },
      { href: "/crm/segments", labelKey: "nav.segments", icon: ChartPie },
      { href: "/crm/history", labelKey: "nav.customerHistory", icon: ClockArrowDown },
    ],
  },
  {
    labelKey: "section.bi",
    items: [
      { href: "/analytics", labelKey: "nav.analytics", icon: ChartNoAxesCombined },
      { href: "/analytics/revenue", labelKey: "nav.revenue", icon: Banknote },
      { href: "/analytics/marketing", labelKey: "nav.marketingReports", icon: Megaphone },
      { href: "/analytics/sales", labelKey: "nav.salesReports", icon: TrendingUp },
      { href: "/consultant", labelKey: "nav.consultant", icon: Sparkles },
      { href: "/analytics/competitors", labelKey: "nav.competitors", icon: Globe },
    ],
  },
  {
    labelKey: "section.automation",
    items: [
      { href: "/automation", labelKey: "nav.automation", icon: Workflow },
      { href: "/automation/active", labelKey: "nav.activeAutomations", icon: Network, badge: "live" },
      { href: "/automation/history", labelKey: "nav.automationHistory", icon: ClockArrowDown },
      { href: "/automation/scheduled", labelKey: "nav.scheduled", icon: Clock },
    ],
  },
  {
    labelKey: "section.system",
    items: [
      { href: "/knowledge", labelKey: "nav.knowledge", icon: BookOpen },
      { href: "/integrations", labelKey: "nav.integrations", icon: Plug },
      { href: "/notifications", labelKey: "nav.notifications", icon: Bell },
      { href: "/team", labelKey: "nav.team", icon: Users },
      { href: "/security", labelKey: "nav.security", icon: Lock },
      { href: "/billing", labelKey: "nav.billing", icon: CreditCard },
      { href: "/approvals", labelKey: "nav.approvals", icon: SquareCheck, badge: "pending" },
      { href: "/settings", labelKey: "nav.settings", icon: Settings },
    ],
  },
];

export const allNavItems: NavItem[] = navSections.flatMap((section) => section.items);

export const departmentIcon: Record<string, LucideIcon> = {
  marketing: Megaphone,
  community: MessagesSquare,
  support: Headphones,
  voice: Headphones,
  sales: Target,
  advertising: Wallet,
  consultancy: BrainCircuit,
};

export const moduleGroups = [
  {
    title: "Plugins & capabilities",
    items: [
      { icon: Bot, title: "Custom agent builder", description: "Compose a new specialist from tools and prompts" },
      { icon: FlaskConical, title: "Sandbox test bench", description: "Replay conversations against draft policies" },
    ],
  },
  {
    title: "Governance",
    items: [
      { icon: ShieldCheck, title: "Policy library", description: "Reusable approval and consent rules" },
      { icon: Lock, title: "Data retention", description: "Configure retention per record class" },
    ],
  },
];

export const pageTitles: Record<string, string> = {
  "/command-center": "nav.commandCenter",
  "/overview": "nav.businessOverview",
  "/activity": "nav.activity",
  "/intelligence": "nav.headquarters",
  "/agents": "nav.agents",
  "/agents/departments": "nav.departments",
  "/agents/performance": "nav.agentPerformance",
  "/agents/memory": "nav.agentMemory",
  "/agents/permissions": "nav.agentPermissions",
  "/marketing": "nav.marketing",
  "/marketing/content-studio": "nav.contentStudio",
  "/marketing/calendar": "nav.contentCalendar",
  "/marketing/accounts": "nav.socialAccounts",
  "/marketing/queue": "nav.publishingQueue",
  "/marketing/audience": "nav.audience",
  "/marketing/community": "nav.community",
  "/inbox": "nav.inbox",
  "/inbox/messenger": "nav.messenger",
  "/inbox/whatsapp": "nav.whatsapp",
  "/inbox/support": "nav.support",
  "/inbox/escalations": "nav.escalations",
  "/voice": "nav.voice",
  "/voice/history": "nav.callHistory",
  "/sales": "nav.sales",
  "/sales/leads": "nav.leadGeneration",
  "/sales/qualification": "nav.leadQualification",
  "/sales/pipeline": "nav.pipeline",
  "/sales/follow-up": "nav.followUp",
  "/sales/appointments": "nav.appointments",
  "/sales/analytics": "nav.conversion",
  "/ads": "nav.facebookAds",
  "/ads/campaigns": "nav.campaigns",
  "/ads/analytics": "nav.campaignAnalytics",
  "/ads/budget": "nav.budget",
  "/ads/optimization": "nav.optimization",
  "/crm": "nav.crm",
  "/crm/contacts": "nav.contacts",
  "/crm/profiles": "nav.profiles",
  "/crm/profiles/[id]": "nav.profiles",
  "/crm/segments": "nav.segments",
  "/crm/history": "nav.customerHistory",
  "/analytics": "nav.analytics",
  "/analytics/revenue": "nav.revenue",
  "/analytics/marketing": "nav.marketingReports",
  "/analytics/sales": "nav.salesReports",
  "/consultant": "nav.consultant",
  "/analytics/competitors": "nav.competitors",
  "/automation": "nav.automation",
  "/automation/active": "nav.activeAutomations",
  "/automation/history": "nav.automationHistory",
  "/automation/scheduled": "nav.scheduled",
  "/knowledge": "nav.knowledge",
  "/integrations": "nav.integrations",
  "/notifications": "nav.notifications",
  "/team": "nav.team",
  "/security": "nav.security",
  "/billing": "nav.billing",
  "/approvals": "nav.approvals",
  "/settings": "nav.settings",
};
