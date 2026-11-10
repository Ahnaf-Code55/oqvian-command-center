"use client";

import { useState } from "react";
import {
  CirclePause,
  CirclePlay,
  Eye,
  MousePointerClick,
  Send,
  Sparkles,
  Target,
  TriangleExclamationPoint,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/overlay";
import { FieldRow, RiskTag, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { formatBdt, formatDate, formatNumber } from "@/lib/format";
import type { Campaign } from "@/lib/types";

export const campaignTone: Record<Campaign["status"], "success" | "warning" | "neutral" | "primary" | "accent"> = {
  active: "success",
  paused: "warning",
  in_review: "accent",
  draft: "neutral",
  completed: "primary",
};

export const campaignStatusLabel: Record<Campaign["status"], string> = {
  active: "Active",
  paused: "Paused",
  in_review: "In review",
  draft: "Draft",
  completed: "Completed",
};

export function cpl(campaign: Campaign) {
  return campaign.leads ? campaign.spentBdt / campaign.leads : 0;
}

export function ctr(campaign: Campaign) {
  return campaign.impressions ? (campaign.clicks / campaign.impressions) * 100 : 0;
}

export function roas(campaign: Campaign) {
  return campaign.spentBdt ? campaign.revenueBdt / campaign.spentBdt : 0;
}

export function CampaignDetailSheet({
  campaign,
  open,
  onClose,
}: {
  campaign: Campaign | null;
  open: boolean;
  onClose: () => void;
}) {
  const { updateCampaign } = useAppStore();
  const { push } = useToast();
  const [budget, setBudget] = useState("");

  if (!campaign) return null;

  const toggleStatus = () => {
    const next = campaign.status === "active" ? "paused" : "active";
    updateCampaign(campaign.id, { status: next });
    push({
      title: next === "paused" ? "Campaign paused" : "Campaign resumed",
      description: `${campaign.name} is now ${next}. In production this calls the Meta Marketing API with an audit record.`,
      variant: next === "paused" ? "warning" : "success",
    });
  };

  const approveLaunch = () => {
    updateCampaign(campaign.id, { status: "active" });
    push({
      title: "Launch approved",
      description: `${campaign.name} would start on ${formatDate(campaign.startDate, { short: true })} at ${formatBdt(campaign.dailyBudgetBdt)}/day. Nothing is published in demo mode.`,
      variant: "success",
    });
  };

  const saveBudget = () => {
    const value = Number(budget);
    if (!Number.isFinite(value) || value <= 0) return;
    updateCampaign(campaign.id, { dailyBudgetBdt: Math.round(value) });
    setBudget("");
    push({ title: "Daily budget updated", description: `${campaign.name} · ${formatBdt(Math.round(value))}/day.`, variant: "success" });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          {campaign.name}
          <Badge tone={campaignTone[campaign.status]}>{campaignStatusLabel[campaign.status]}</Badge>
        </span>
      }
      description={`${campaign.id} · ${campaign.objective} · ${campaign.audience}`}
      width="max-w-xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] text-muted-2">Demo account · no live spend</span>
          <div className="flex gap-2">
            {campaign.status === "in_review" && (
              <Button size="sm" variant="primary" icon={<Send className="size-3.5" />} onClick={approveLaunch}>
                Approve launch
              </Button>
            )}
            {(campaign.status === "active" || campaign.status === "paused") && (
              <Button
                size="sm"
                variant={campaign.status === "active" ? "secondary" : "success"}
                icon={campaign.status === "active" ? <CirclePause className="size-3.5" /> : <CirclePlay className="size-3.5" />}
                onClick={toggleStatus}
              >
                {campaign.status === "active" ? "Pause" : "Resume"}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Spent", value: formatBdt(campaign.spentBdt, { compact: true }) },
            { label: "Leads", value: String(campaign.leads) },
            { label: "ROAS", value: campaign.spentBdt ? `${roas(campaign).toFixed(2)}×` : "—" },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-border bg-surface p-2.5">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">{item.label}</p>
              <p className="mt-1 text-[16px] font-semibold tabular">{item.value}</p>
            </div>
          ))}
        </div>

        <dl>
          <FieldRow label="Daily budget">{formatBdt(campaign.dailyBudgetBdt)}</FieldRow>
          <FieldRow label="Impressions">{formatNumber(campaign.impressions)}</FieldRow>
          <FieldRow label="Reach">{formatNumber(campaign.reach)}</FieldRow>
          <FieldRow label="Clicks">{formatNumber(campaign.clicks)}</FieldRow>
          <FieldRow label="CTR">{ctr(campaign).toFixed(2)}%</FieldRow>
          <FieldRow label="Cost per lead">{campaign.leads ? formatBdt(cpl(campaign), { precise: true }) : "—"}</FieldRow>
          <FieldRow label="Conversions">{campaign.conversions}</FieldRow>
          <FieldRow label="Attributed revenue">{formatBdt(campaign.revenueBdt)}</FieldRow>
          <FieldRow label="Creative">{campaign.creative}</FieldRow>
          <FieldRow label="Start">{formatDate(campaign.startDate, { short: true })}</FieldRow>
          <FieldRow label="End">{campaign.endDate ? formatDate(campaign.endDate, { short: true }) : "running"}</FieldRow>
          <FieldRow label="Data"><SourceTag source="demo" /></FieldRow>
        </dl>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-border bg-surface p-2.5">
            <p className="flex items-center gap-1 text-[10.5px] text-muted-2"><Eye className="size-3" /> Frequency</p>
            <p className="mt-1 text-[13px] font-medium tabular">{campaign.reach ? (campaign.impressions / campaign.reach).toFixed(2) : "—"}</p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-2.5">
            <p className="flex items-center gap-1 text-[10.5px] text-muted-2"><MousePointerClick className="size-3" /> Click-to-lead</p>
            <p className="mt-1 text-[13px] font-medium tabular">{campaign.clicks ? ((campaign.leads / campaign.clicks) * 100).toFixed(1) : "—"}%</p>
          </div>
        </div>

        {campaign.recommendation ? (
          <Card>
            <CardHeader
              title="Agent recommendation"
              subtitle="A proposal, not an action."
              icon={<Sparkles className="size-4" />}
              actions={<RiskTag risk={campaign.recommendation.risk} />}
            />
            <CardBody className="space-y-2 pt-3">
              <p className="text-[12px] font-medium">{campaign.recommendation.title}</p>
              <p className="text-[11.5px] leading-4 text-muted">{campaign.recommendation.detail}</p>
              <div className="flex items-center justify-between rounded-md border border-border bg-surface px-2.5 py-1.5">
                <span className="flex items-center gap-1 text-[10.5px] text-muted-2"><Target className="size-3" /> {campaign.recommendation.impact}</span>
                <Badge tone="primary">{Math.round(campaign.recommendation.confidence * 100)}% confidence</Badge>
              </div>
              <div className="flex gap-2 pt-1">
                <Button
                  size="xs"
                  variant="primary"
                  onClick={() =>
                    push({
                      title: "Recommendation accepted",
                      description: "Queued for the ads operator. Budget and creative changes need approval before they reach Meta.",
                      variant: "success",
                    })
                  }
                >
                  Accept
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => push({ title: "Recommendation dismissed", description: "The analyst will not repeat this suggestion for seven days.", variant: "info" })}
                >
                  Dismiss
                </Button>
              </div>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardHeader title="No recommendation yet" subtitle="The analyst needs at least 3 days of delivery." icon={<Sparkles className="size-4" />} />
            <CardBody className="pt-3 text-[11.5px] text-muted">This campaign has not run long enough to recommend a change.</CardBody>
          </Card>
        )}

        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="text-[11px] font-medium">Adjust daily budget</p>
          <div className="mt-1.5 flex gap-2">
            <input
              type="number"
              min={100}
              step={100}
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              placeholder={String(campaign.dailyBudgetBdt)}
              className="h-8 w-32 rounded-md border border-border bg-card px-2 text-[12px] tabular"
              aria-label="New daily budget"
            />
            <Button size="xs" variant="secondary" disabled={!budget} onClick={saveBudget}>Save</Button>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-2">
            <TriangleExclamationPoint className="size-3" /> Above the daily cap, this becomes an approval request.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium"><Users className="size-3.5" /> Audience</p>
          <p className="mt-1 text-[11px] leading-4 text-muted">{campaign.audience}</p>
        </div>
      </div>
    </Sheet>
  );
}

export function CampaignMiniStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">{label}</p>
      <p className="mt-0.5 text-[12.5px] font-medium tabular">{value}</p>
      {hint && <p className="text-[9.5px] text-muted-2">{hint}</p>}
    </div>
  );
}

export function BudgetPacing({ spent, cap }: { spent: number; cap: number }) {
  const pct = Math.min(100, (spent / cap) * 100);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-muted">Monthly pacing</span>
        <span className="tabular">{formatBdt(spent)} / {formatBdt(cap)}</span>
      </div>
      <Progress value={pct} height={6} tone={pct > 90 ? "danger" : pct > 75 ? "warning" : "primary"} />
    </div>
  );
}
