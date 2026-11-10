export type Locale = "bn" | "en";

export type DepartmentId =
  | "marketing"
  | "community"
  | "support"
  | "voice"
  | "sales"
  | "advertising"
  | "consultancy";

export interface Department {
  id: DepartmentId;
  name: string;
  nameBn: string;
  tagline: string;
  description: string;
  accent: string;
  agentCount: number;
}

export type AgentStatus = "working" | "idle" | "paused" | "error" | "approval";
export type Autonomy = "readonly" | "recommend" | "approve" | "autonomous";

export interface AgentTask {
  id: string;
  title: string;
  status: "queued" | "running" | "done" | "failed" | "awaiting_approval";
  startedAt: string;
  durationSec: number;
}

export interface AgentRun {
  id: string;
  action: string;
  status: "success" | "failed" | "awaiting_approval";
  at: string;
  latencyMs: number;
  tokens: number;
  costBdt: number;
}

export interface Agent {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  department: DepartmentId;
  role: string;
  description: string;
  status: AgentStatus;
  enabled: boolean;
  model: "fast" | "reasoning" | "balanced";
  autonomy: Autonomy;
  requiresApproval: boolean;
  tools: string[];
  knowledgeScope: string[];
  capabilities: string[];
  guardrails: string[];
  metrics: {
    tasksCompleted: number;
    successRate: number;
    avgLatencySec: number;
    tokensMonth: number;
    costMonthBdt: number;
    humanInterventions: number;
  };
  lastActiveAt: string;
  currentTask?: string;
  tasks: AgentTask[];
  runs: AgentRun[];
}

export type LeadStage =
  | "new"
  | "contacted"
  | "qualified"
  | "consultation"
  | "proposal"
  | "negotiation"
  | "converted"
  | "lost";

export interface LeadNote {
  at: string;
  author: string;
  body: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  location: string;
  locale: Locale;
  source: "Facebook" | "Instagram" | "Messenger" | "WhatsApp" | "Website" | "Phone" | "Referral";
  requirement: string;
  score: number;
  stage: LeadStage;
  valueBdt: number;
  agentSlug: string;
  followUpAt: string;
  createdAt: string;
  lastTouchAt: string;
  tags: string[];
  consent: boolean;
  notes: LeadNote[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  location: string;
  locale: Locale;
  segment: "new" | "high_value" | "repeat" | "at_risk" | "dormant";
  lifetimeValueBdt: number;
  sentiment: "positive" | "neutral" | "negative";
  since: string;
  orders: number;
  tags: string[];
}

export type Channel = "messenger" | "instagram" | "whatsapp" | "webchat" | "phone";
export type ConversationStatus = "ai_handled" | "human" | "waiting" | "escalated" | "closed";

export interface ChatMessage {
  id: string;
  direction: "in" | "out" | "system";
  authorType: "customer" | "ai" | "human" | "system";
  author: string;
  body: string;
  at: string;
  locale: Locale;
  meta?: string;
}

export interface Conversation {
  id: string;
  customerId: string;
  customerName: string;
  channel: Channel;
  status: ConversationStatus;
  sentiment: "positive" | "neutral" | "negative";
  score: number;
  unread: number;
  assignedAgent: string;
  assignedHuman?: string;
  tags: string[];
  lastMessageAt: string;
  preview: string;
  topic: string;
  messages: ChatMessage[];
}

export interface Call {
  id: string;
  direction: "inbound" | "outbound";
  from: string;
  to: string;
  customerName: string;
  customerId?: string;
  status: "completed" | "missed" | "in_progress" | "transferred" | "failed";
  outcome: string;
  durationSec: number;
  locale: Locale;
  agentSlug: string;
  provider: string;
  consent: boolean;
  sentiment: "positive" | "neutral" | "negative";
  costBdt: number;
  startedAt: string;
  summary: string;
  transcript: { speaker: "ai" | "customer" | "system"; text: string; at: number }[];
}

export interface Campaign {
  id: string;
  name: string;
  objective: "Leads" | "Messages" | "Traffic" | "Conversions" | "Awareness";
  status: "active" | "paused" | "completed" | "draft" | "in_review";
  dailyBudgetBdt: number;
  spentBdt: number;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  conversions: number;
  revenueBdt: number;
  startDate: string;
  endDate?: string;
  creative: string;
  audience: string;
  recommendation?: {
    title: string;
    detail: string;
    impact: string;
    risk: "low" | "medium" | "high";
    confidence: number;
  };
}

export type ContentStatus = "draft" | "in_review" | "approved" | "scheduled" | "published" | "rejected";

export interface ContentItem {
  id: string;
  title: string;
  platform: "facebook" | "instagram" | "both";
  caption: string;
  captionBn?: string;
  hashtags: string[];
  mediaKind: "image" | "video" | "carousel" | "text";
  status: ContentStatus;
  approval: "pending" | "approved" | "rejected" | "not_required";
  scheduledFor?: string;
  publishedAt?: string;
  agentSlug: string;
  category: string;
  metrics?: { reach: number; engagement: number; clicks: number };
  accent: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger: string;
  triggerType: "event" | "schedule" | "webhook";
  status: "active" | "paused" | "draft" | "error";
  steps: { agent: string; action: string; agentSlug: string }[];
  runsTotal: number;
  successRate: number;
  lastRunAt: string;
  avgDurationSec: number;
  schedule?: string;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  workflowName: string;
  status: "success" | "failed" | "running";
  startedAt: string;
  durationSec: number;
  trigger: string;
  failedStep?: string;
  error?: string;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: "Products" | "Pricing" | "Policies" | "Services" | "FAQ" | "Brand";
  fileType: "pdf" | "docx" | "txt" | "md";
  sizeKb: number;
  version: number;
  status: "indexed" | "processing" | "failed";
  chunks: number;
  locale: Locale;
  visibility: "all_agents" | "customer_facing" | "restricted";
  updatedAt: string;
  owner: string;
}

export interface Approval {
  id: string;
  kind: "content" | "budget" | "outbound_call" | "refund" | "workflow" | "policy";
  title: string;
  summary: string;
  requestedBy: string;
  agentSlug: string;
  risk: "low" | "medium" | "high";
  status: "pending" | "approved" | "rejected" | "revision";
  createdAt: string;
  evidence?: string[];
  amountBdt?: number;
}

export interface AppNotification {
  id: string;
  level: "info" | "success" | "warning" | "critical";
  title: string;
  body: string;
  href: string;
  at: string;
  read: boolean;
  category: "lead" | "content" | "system" | "billing" | "agent" | "voice";
}

export interface ActivityEvent {
  id: string;
  agentSlug: string;
  agentName: string;
  department: DepartmentId;
  action: string;
  target: string;
  at: string;
  status: "success" | "running" | "awaiting_approval" | "failed";
  href: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Manager" | "Marketing Lead" | "Sales Lead" | "Support Lead" | "Viewer";
  status: "active" | "invited" | "suspended";
  lastActiveAt: string;
  mfa: boolean;
  access: string[];
}

export interface Integration {
  id: string;
  provider: string;
  category: "social" | "messaging" | "ads" | "voice" | "ai" | "automation" | "payments" | "email";
  status: "connected" | "not_configured" | "error" | "demo";
  account?: string;
  scopes: string[];
  lastSyncAt?: string;
  note: string;
  docsUrl: string;
  requiredEnv: string[];
}

export interface Kpi {
  key: string;
  label: string;
  labelBn: string;
  value: number;
  format: "number" | "bdt" | "percent" | "duration";
  delta: number;
  source: "measured" | "estimated" | "demo";
  hint: string;
}
