import type { LucideIcon } from "lucide-react";
import { Activity, Banknote, ChartColumn, Bell, BookOpen, Bot, BrainCircuit, Building, CalendarCheck, CalendarDays, ChartNoAxesCombined, SquareCheck, Clock, ContactRound, CreditCard, FlaskConical, Gauge, GitBranch, Globe, LifeBuoy, Headphones, ClockArrowDown, Inbox, Kanban, Layers, LayoutDashboard, ChartLine, ListChecks, Lock, Megaphone, MessagesSquare, Network, ChartPie, Plug, Send, Settings, Share2, ShieldCheck, Sparkles, Target, TrendingUp, UserRound, Users, Wallet, Workflow, Mail, Phone, PhoneCall, MessageCircle } from "lucide-react";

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
      { href: "/inbox", labelKey: "nav.inbox", icon: Mail, badge: 6 },
      { href: "/inbox/messenger", labelKey: "nav.messenger", icon: MessageCircle },
      { href: "/inbox/whatsapp", labelKey: "nav.whatsapp", icon: Phone },
      { href: "/voice", labelKey: "nav.voice", icon: PhoneCall },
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

export const pageTitles: Record<string, string> = Object.fromEntries([
  ...allNavItems.map((item): [string, string] => [item.href, item.labelKey]),
  ["/crm/profiles/[id]", "nav.profiles"],
]);

/** Each destination keeps its own recognisable colour: Gmail red for mail, phone green for calls, and so on. */
const iconColors: Record<string, string> = Object.fromEntries([
  ["/command-center", "var(--ic-blue)"], ["/overview", "var(--ic-slate)"], ["/activity", "var(--ic-red)"],
  ["/intelligence", "var(--ic-yellow)"], ["/agents", "var(--ic-blue)"], ["/agents/departments", "var(--ic-slate)"],
  ["/agents/performance", "var(--ic-green)"], ["/agents/memory", "var(--ic-purple)"], ["/agents/permissions", "var(--ic-green)"],
  ["/marketing", "var(--ic-orange)"], ["/marketing/content-studio", "var(--ic-yellow)"], ["/marketing/calendar", "var(--ic-blue)"],
  ["/marketing/accounts", "var(--ic-facebook)"], ["/marketing/queue", "var(--ic-blue)"], ["/marketing/audience", "var(--ic-instagram)"],
  ["/marketing/community", "var(--ic-instagram)"],
  ["/inbox", "var(--ic-mail)"], ["/inbox/messenger", "var(--ic-messenger)"], ["/inbox/whatsapp", "var(--ic-whatsapp)"],
  ["/voice", "var(--ic-phone)"], ["/voice/history", "var(--ic-phone)"], ["/inbox/support", "var(--ic-blue)"], ["/inbox/escalations", "var(--ic-red)"],
  ["/sales", "var(--ic-green)"], ["/sales/leads", "var(--ic-red)"], ["/sales/qualification", "var(--ic-orange)"], ["/sales/pipeline", "var(--ic-purple)"],
  ["/sales/follow-up", "var(--ic-blue)"], ["/sales/appointments", "var(--ic-calendar)"], ["/sales/analytics", "var(--ic-green)"],
  ["/ads", "var(--ic-facebook)"], ["/ads/campaigns", "var(--ic-facebook)"], ["/ads/analytics", "var(--ic-blue)"], ["/ads/budget", "var(--ic-green)"],
  ["/ads/optimization", "var(--ic-yellow)"],
  ["/crm", "var(--ic-blue)"], ["/crm/contacts", "var(--ic-mail)"], ["/crm/profiles", "var(--ic-purple)"], ["/crm/segments", "var(--ic-orange)"],
  ["/crm/history", "var(--ic-slate)"],
  ["/analytics", "var(--ic-blue)"], ["/analytics/revenue", "var(--ic-green)"], ["/analytics/marketing", "var(--ic-orange)"],
  ["/analytics/sales", "var(--ic-green)"], ["/consultant", "var(--ic-yellow)"], ["/analytics/competitors", "var(--ic-blue)"],
  ["/automation", "var(--ic-purple)"], ["/automation/active", "var(--ic-green)"], ["/automation/history", "var(--ic-slate)"],
  ["/automation/scheduled", "var(--ic-calendar)"],
  ["/knowledge", "var(--ic-yellow)"], ["/integrations", "var(--ic-purple)"], ["/notifications", "var(--ic-red)"], ["/team", "var(--ic-blue)"],
  ["/security", "var(--ic-green)"], ["/billing", "var(--ic-green)"], ["/approvals", "var(--ic-green)"], ["/settings", "var(--ic-slate)"],
]);
export const navIconColor = (href: string) => iconColors[href] ?? "var(--muted-2)";
