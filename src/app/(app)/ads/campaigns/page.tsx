"use client";

import { useMemo, useState } from "react";
import {
  CirclePause,
  CirclePlay,
  Download,
  Megaphone,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { CampaignDetailSheet, campaignStatusLabel, campaignTone, cpl, roas } from "@/components/domain/campaign-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { adAccount } from "@/lib/data/marketing";
import { downloadCsv } from "@/lib/export";
import { formatBdt } from "@/lib/format";
import type { Campaign } from "@/lib/types";

type StatusFilter = "all" | Campaign["status"];

const emptyForm = {
  name: "",
  objective: "Leads" as Campaign["objective"],
  dailyBudgetBdt: "800",
  audience: "",
  creative: "",
  startDate: "",
  message: "",
};

export default function CampaignsPage() {
  const { campaigns, addCampaign, updateCampaign } = useAppStore();
  const { push } = useToast();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campaigns.filter((campaign) => {
      if (status !== "all" && campaign.status !== status) return false;
      if (!q) return true;
      return (
        campaign.name.toLowerCase().includes(q) ||
        campaign.id.toLowerCase().includes(q) ||
        campaign.audience.toLowerCase().includes(q) ||
        campaign.creative.toLowerCase().includes(q)
      );
    });
  }, [campaigns, status, query]);

  const toggle = (campaign: Campaign) => {
    const next = campaign.status === "active" ? "paused" : "active";
    updateCampaign(campaign.id, { status: next });
    push({
      title: next === "paused" ? "Campaign paused" : "Campaign resumed",
      description: `${campaign.name}. Local state only — no delivery change is sent to Meta.`,
      variant: next === "paused" ? "warning" : "success",
    });
  };

  const create = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 6) next.name = "Give the campaign a descriptive name.";
    if (!form.audience.trim()) next.audience = "Describe who should see this.";
    if (!form.creative.trim()) next.creative = "Name the creative that will run.";
    const budget = Number(form.dailyBudgetBdt);
    if (!Number.isFinite(budget) || budget < 100) next.dailyBudgetBdt = "Minimum daily budget is ৳100.";
    if (budget > adAccount.dailyCapBdt) next.dailyBudgetBdt = `Above the ৳${adAccount.dailyCapBdt.toLocaleString("en-IN")} daily cap — this would need owner approval.`;
    if (!form.startDate) next.startDate = "Pick a start date.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const campaign: Campaign = {
      id: `CMP-${910 + Math.floor(Math.random() * 89)}`,
      name: form.name.trim(),
      objective: form.objective,
      status: "in_review",
      dailyBudgetBdt: Math.round(budget),
      spentBdt: 0,
      impressions: 0,
      reach: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      revenueBdt: 0,
      startDate: new Date(form.startDate).toISOString(),
      creative: form.creative.trim(),
      audience: form.audience.trim(),
      recommendation: {
        title: "Review before launch",
        detail: form.message.trim() || "New campaign created by the owner. Check audience, creative and landing destination before approving.",
        impact: "Unknown until delivery starts",
        risk: "medium",
        confidence: 0.5,
      },
    };
    addCampaign(campaign);
    setCreateOpen(false);
    setForm(emptyForm);
    setErrors({});
    push({ title: "Campaign created", description: `${campaign.name} is in review. It will not run until you approve it.`, variant: "success" });
  };

  const columns: Column<Campaign>[] = [
    {
      id: "name",
      header: "Campaign",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.objective} · {row.audience}</p>
        </div>
      ),
      accessor: (row) => row.name,
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      cell: (row) => <Badge tone={campaignTone[row.status]}>{campaignStatusLabel[row.status]}</Badge>,
      accessor: (row) => row.status,
    },
    {
      id: "budget",
      header: "Daily",
      align: "right",
      width: "85px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.dailyBudgetBdt)}</span>,
      accessor: (row) => row.dailyBudgetBdt,
    },
    {
      id: "spend",
      header: "Spent",
      align: "right",
      width: "85px",
      cell: (row) => <span className="tabular text-[11.5px] text-muted">{formatBdt(row.spentBdt, { compact: true })}</span>,
      accessor: (row) => row.spentBdt,
    },
    {
      id: "leads",
      header: "Leads",
      align: "right",
      width: "70px",
      cell: (row) => <span className="tabular text-[11.5px]">{row.leads}</span>,
      accessor: (row) => row.leads,
    },
    {
      id: "cpl",
      header: "CPL",
      align: "right",
      width: "85px",
      cell: (row) => <span className="tabular text-[11.5px] text-muted">{row.leads ? formatBdt(cpl(row), { precise: true }) : "—"}</span>,
      accessor: (row) => cpl(row),
    },
    {
      id: "roas",
      header: "ROAS",
      align: "right",
      width: "75px",
      cell: (row) => <span className={`tabular text-[11.5px] ${roas(row) >= 3 ? "text-success" : roas(row) > 0 ? "text-warning" : "text-muted-2"}`}>{roas(row) ? `${roas(row).toFixed(2)}×` : "—"}</span>,
      accessor: (row) => roas(row),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "110px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          {(row.status === "active" || row.status === "paused") && (
            <Button
              size="xs"
              variant="ghost"
              icon={row.status === "active" ? <CirclePause className="size-3" /> : <CirclePlay className="size-3" />}
              onClick={() => toggle(row)}
            >
              {row.status === "active" ? "Pause" : "Resume"}
            </Button>
          )}
          {row.status === "in_review" && (
            <Button size="xs" variant="secondary" onClick={() => setActiveCampaign(row)}>Review</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Megaphone className="size-3" /> Advertising / campaigns
          </>
        }
        title="Campaigns"
        description="Plan, pause and review every paid campaign. New campaigns enter review; nothing launches without approval."
        meta={
          <>
            <Badge tone="primary">{campaigns.filter((item) => item.status === "active").length} active</Badge>
            <Badge tone="accent">{campaigns.filter((item) => item.status === "in_review").length} in review</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() =>
                downloadCsv(
                  "rongdhonu-campaigns",
                  filtered.map((row) => ({
                    id: row.id,
                    name: row.name,
                    objective: row.objective,
                    status: row.status,
                    daily_budget_bdt: row.dailyBudgetBdt,
                    spent_bdt: row.spentBdt,
                    impressions: row.impressions,
                    clicks: row.clicks,
                    leads: row.leads,
                    conversions: row.conversions,
                    revenue_bdt: row.revenueBdt,
                    start_date: row.startDate,
                  })),
                )
              }
            >
              Export
            </Button>
            <Button size="sm" variant="primary" icon={<Plus className="size-3.5" />} onClick={() => setCreateOpen(true)}>
              New campaign
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total spend", value: formatBdt(campaigns.reduce((sum, row) => sum + row.spentBdt, 0), { compact: true }), hint: "Across every campaign" },
          { label: "Total leads", value: String(campaigns.reduce((sum, row) => sum + row.leads, 0)), hint: "Paid only" },
          { label: "Blended CPL", value: formatBdt(campaigns.reduce((sum, row) => sum + row.spentBdt, 0) / Math.max(1, campaigns.reduce((sum, row) => sum + row.leads, 0)), { precise: true }), hint: "Spend ÷ leads" },
          { label: "Blended ROAS", value: `${(campaigns.reduce((sum, row) => sum + row.revenueBdt, 0) / Math.max(1, campaigns.reduce((sum, row) => sum + row.spentBdt, 0))).toFixed(2)}×`, hint: "Modelled revenue" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[20px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader
          title="All campaigns"
          subtitle="Filter by status, search by name, audience or creative."
          icon={<Target className="size-4" />}
          actions={
            <Tabs
              value={status}
              onValueChange={setStatus}
              size="sm"
              tabs={[
                { id: "all", label: "All", count: campaigns.length },
                { id: "active", label: "Active", count: campaigns.filter((row) => row.status === "active").length },
                { id: "paused", label: "Paused", count: campaigns.filter((row) => row.status === "paused").length },
                { id: "in_review", label: "Review", count: campaigns.filter((row) => row.status === "in_review").length },
                { id: "draft", label: "Draft", count: campaigns.filter((row) => row.status === "draft").length },
              ]}
            />
          }
        />
        <DataTable
          data={filtered}
          columns={columns}
          pageSize={10}
          dense
          onRowClick={setActiveCampaign}
          toolbar={
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search campaigns…"
              className="h-8 w-64 rounded-md border border-border bg-surface px-2.5 text-[12px]"
              aria-label="Search campaigns"
            />
          }
        />
      </Card>

      <ProvenanceNote className="mt-4">
        Campaign records are demo fixtures and changes persist only in this browser. A production deployment would call the Meta
        Marketing API behind an approval workflow and an immutable audit log.
      </ProvenanceNote>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New campaign"
        description="It lands in review. You approve the launch separately."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={create}>Create campaign</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Campaign name" required error={errors.name}>
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="Winter Full-Home — Dhaka" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Objective">
              <Select value={form.objective} onChange={(event) => setForm((prev) => ({ ...prev, objective: event.target.value as Campaign["objective"] }))}>
                {["Leads", "Messages", "Traffic", "Conversions", "Awareness"].map((objective) => (
                  <option key={objective} value={objective}>{objective}</option>
                ))}
              </Select>
            </Field>
            <Field label="Daily budget (৳)" required error={errors.dailyBudgetBdt} hint={`Cap is ৳${adAccount.dailyCapBdt.toLocaleString("en-IN")}/day`}>
              <Input value={form.dailyBudgetBdt} onChange={(event) => setForm((prev) => ({ ...prev, dailyBudgetBdt: event.target.value }))} inputMode="numeric" />
            </Field>
          </div>
          <Field label="Audience" required error={errors.audience}>
            <Input value={form.audience} onChange={(event) => setForm((prev) => ({ ...prev, audience: event.target.value }))} placeholder="Dhaka · 30–50 · homeowners · interest: interior design" />
          </Field>
          <Field label="Creative" required error={errors.creative}>
            <Input value={form.creative} onChange={(event) => setForm((prev) => ({ ...prev, creative: event.target.value }))} placeholder="Duplex walkthrough video" />
          </Field>
          <Field label="Start date" required error={errors.startDate}>
            <Input type="date" value={form.startDate} onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))} />
          </Field>
          <Field label="Note for the reviewer" hint="Optional. What should they check?">
            <Textarea value={form.message} onChange={(event) => setForm((prev) => ({ ...prev, message: event.target.value }))} className="min-h-16" placeholder="New creative from the winter shoot. Confirm the landing page is live." />
          </Field>
          <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary-soft px-3 py-2">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <p className="text-[10.5px] leading-4 text-muted">
              The optimiser will not raise this budget on its own. Any increase above the daily cap creates an approval request.
            </p>
          </div>
        </div>
      </Modal>

      <CampaignDetailSheet campaign={activeCampaign} open={Boolean(activeCampaign)} onClose={() => setActiveCampaign(null)} />
    </>
  );
}
