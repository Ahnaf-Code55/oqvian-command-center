"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { agentsSeed } from "@/lib/data/agents";
import { approvalsSeed, notificationsSeed } from "@/lib/data/ops";
import { contentSeed } from "@/lib/data/marketing";
import { campaignsSeed } from "@/lib/data/marketing";
import { leadsSeed } from "@/lib/data/crm";
import type {
  Agent,
  Approval,
  AppNotification,
  Autonomy,
  Campaign,
  ContentItem,
  Lead,
  LeadStage,
  Locale,
} from "@/lib/types";

/* ------------------------------------------------------------------ toasts */
export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info" | "warning";
}

interface ToastValue {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    clearTimeout(timers.current[id]);
    delete timers.current[id];
  }, []);

  const push = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).slice(2, 9);
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      timers.current[id] = setTimeout(() => dismiss(id), 4600);
    },
    [dismiss],
  );

  useEffect(() => {
    const snapshot = timers.current;
    return () => Object.values(snapshot).forEach(clearTimeout);
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, push, dismiss }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

/* -------------------------------------------------------------- app store */
export type AutonomySettings = {
  content: Autonomy;
  support: Autonomy;
  calling: Autonomy;
  advertising: Autonomy;
  payments: Autonomy;
  dailySpendCapBdt: number;
  monthlySpendCapBdt: number;
  outboundCallingEnabled: boolean;
  recordingConsentRequired: boolean;
  approvalTimeoutMinutes: number;
};

interface AppState {
  agents: Agent[];
  leads: Lead[];
  content: ContentItem[];
  campaigns: Campaign[];
  approvals: Approval[];
  notifications: AppNotification[];
  autonomy: AutonomySettings;
  emergencyStopped: boolean;
  hydrated: boolean;
}

interface AppActions {
  toggleAgent: (slug: string) => void;
  setAgentAutonomy: (slug: string, autonomy: Autonomy) => void;
  setAgentApproval: (slug: string, requiresApproval: boolean) => void;
  moveLead: (id: string, stage: LeadStage) => void;
  addLead: (lead: Lead) => void;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  approveContent: (id: string) => void;
  rejectContent: (id: string, reason?: string) => void;
  scheduleContent: (id: string, iso: string) => void;
  publishContent: (id: string) => void;
  addContent: (item: ContentItem) => void;
  updateContent: (id: string, patch: Partial<ContentItem>) => void;
  deleteContent: (id: string) => void;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  addCampaign: (campaign: Campaign) => void;
  decideApproval: (
    id: string,
    decision: "approved" | "rejected" | "revision",
    note?: string,
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setAutonomy: (patch: Partial<AutonomySettings>) => void;
  setEmergencyStop: (stopped: boolean) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<(AppState & AppActions) | null>(null);

const STORAGE_KEY = "oqvian.state.v1";

const initialAutonomy: AutonomySettings = {
  content: "approve",
  support: "autonomous",
  calling: "approve",
  advertising: "recommend",
  payments: "readonly",
  dailySpendCapBdt: 5000,
  monthlySpendCapBdt: 80000,
  outboundCallingEnabled: false,
  recordingConsentRequired: true,
  approvalTimeoutMinutes: 240,
};

function seedState(): AppState {
  return {
    agents: agentsSeed,
    leads: leadsSeed,
    content: contentSeed,
    campaigns: campaignsSeed,
    approvals: approvalsSeed,
    notifications: notificationsSeed,
    autonomy: initialAutonomy,
    emergencyStopped: false,
    hydrated: false,
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(seedState);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        setState((prev) => ({ ...prev, ...parsed, campaigns: parsed.campaigns ?? prev.campaigns, hydrated: true }));
      } else {
        setState((prev) => ({ ...prev, hydrated: true }));
      }
    } catch {
      setState((prev) => ({ ...prev, hydrated: true }));
    }
  }, []);

  const persist = useCallback((next: AppState) => {
    if (next.hydrated) {
      const { agents, leads, content, campaigns, approvals, notifications, autonomy, emergencyStopped } = next;
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ agents, leads, content, campaigns, approvals, notifications, autonomy, emergencyStopped }),
      );
    }
  }, []);

  const mutate = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const actions = useMemo<AppActions>(
    () => ({
      toggleAgent: (slug) =>
        mutate((prev) => ({
          ...prev,
          agents: prev.agents.map((a) =>
            a.slug === slug
              ? { ...a, enabled: !a.enabled, status: a.enabled ? "paused" : "idle" }
              : a,
          ),
        })),
      setAgentAutonomy: (slug, autonomy) =>
        mutate((prev) => ({
          ...prev,
          agents: prev.agents.map((a) => (a.slug === slug ? { ...a, autonomy } : a)),
        })),
      setAgentApproval: (slug, requiresApproval) =>
        mutate((prev) => ({
          ...prev,
          agents: prev.agents.map((a) => (a.slug === slug ? { ...a, requiresApproval } : a)),
        })),
      moveLead: (id, stage) =>
        mutate((prev) => ({
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === id ? { ...l, stage, lastTouchAt: new Date().toISOString() } : l,
          ),
        })),
      addLead: (lead) => mutate((prev) => ({ ...prev, leads: [lead, ...prev.leads] })),
      updateLead: (id, patch) =>
        mutate((prev) => ({
          ...prev,
          leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        })),
      approveContent: (id) =>
        mutate((prev) => ({
          ...prev,
          content: prev.content.map((c) =>
            c.id === id ? { ...c, approval: "approved", status: c.scheduledFor ? "scheduled" : "approved" } : c,
          ),
        })),
      rejectContent: (id) =>
        mutate((prev) => ({
          ...prev,
          content: prev.content.map((c) =>
            c.id === id ? { ...c, approval: "rejected", status: "draft" } : c,
          ),
        })),
      scheduleContent: (id, iso) =>
        mutate((prev) => ({
          ...prev,
          content: prev.content.map((c) =>
            c.id === id ? { ...c, scheduledFor: iso, status: "scheduled" } : c,
          ),
        })),
      publishContent: (id) =>
        mutate((prev) => ({
          ...prev,
          content: prev.content.map((c) =>
            c.id === id
              ? { ...c, status: "published", publishedAt: new Date().toISOString() }
              : c,
          ),
        })),
      addContent: (item) => mutate((prev) => ({ ...prev, content: [item, ...prev.content] })),
      updateContent: (id, patch) =>
        mutate((prev) => ({
          ...prev,
          content: prev.content.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
      deleteContent: (id) =>
        mutate((prev) => ({ ...prev, content: prev.content.filter((c) => c.id !== id) })),
      updateCampaign: (id, patch) =>
        mutate((prev) => ({
          ...prev,
          campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
      addCampaign: (campaign) =>
        mutate((prev) => ({ ...prev, campaigns: [campaign, ...prev.campaigns] })),
      decideApproval: (id, decision, note) =>
        mutate((prev) => ({
          ...prev,
          approvals: prev.approvals.map((a) =>
            a.id === id
              ? { ...a, status: decision, evidence: note ? [note] : a.evidence }
              : a,
          ),
        })),
      markNotificationRead: (id) =>
        mutate((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllNotificationsRead: () =>
        mutate((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
        })),
      setAutonomy: (patch) =>
        mutate((prev) => ({ ...prev, autonomy: { ...prev.autonomy, ...patch } })),
      setEmergencyStop: (stopped) =>
        mutate((prev) => ({
          ...prev,
          emergencyStopped: stopped,
          agents: prev.agents.map((a) =>
            stopped
              ? { ...a, status: "paused" as const }
              : a.enabled
                ? { ...a, status: a.status === "paused" ? "idle" : a.status }
                : a,
          ),
        })),
      resetDemo: () => {
        window.localStorage.removeItem(STORAGE_KEY);
        setState({ ...seedState(), hydrated: true });
      },
    }),
    [mutate],
  );

  return <StoreContext.Provider value={{ ...state, ...actions }}>{children}</StoreContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}

export function useLeadStageLabel(stage: LeadStage, locale: Locale) {
  const map: Record<LeadStage, { en: string; bn: string }> = {
    new: { en: "New lead", bn: "নতুন লিড" },
    contacted: { en: "Contacted", bn: "যোগাযোগ হয়েছে" },
    qualified: { en: "Qualified", bn: "যোগ্য" },
    consultation: { en: "Consultation scheduled", bn: "পরামর্শ নির্ধারিত" },
    proposal: { en: "Proposal sent", bn: "প্রস্তাব পাঠানো" },
    negotiation: { en: "Negotiation", bn: "আলোচনা" },
    converted: { en: "Converted", bn: "রূপান্তরিত" },
    lost: { en: "Lost", bn: "হারানো" },
  };
  return map[stage][locale];
}
