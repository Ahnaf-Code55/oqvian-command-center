"use client";

import { useMemo, useState } from "react";
import { CircleDollarSign, Gauge, Lock, ShieldCheck, TriangleExclamationPoint } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input } from "@/components/ui/form";
import { LineTrend } from "@/components/charts/charts";
import { BudgetPacing, campaignStatusLabel, campaignTone } from "@/components/domain/campaign-detail";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { useAppStore, useToast } from "@/lib/store";
import { adAccount } from "@/lib/data/marketing";
import { formatBdt, formatDate } from "@/lib/format";
import type { Campaign } from "@/lib/types";

const pacing = (() => {
  let cumulative = 0;
  return Array.from({ length: 30 }, (_, index) => {
    cumulative += 9_200 + ((index * 137) % 2_600);
    return {
      day: `D${index + 1}`,
      spend: cumulative,
      cap: adAccount.monthlyCapBdt,
    };
  });
})();

interface Request {
  id: string;
  campaign: string;
  requestedBy: string;
  change: string;
  reason: string;
  at: string;
  status: "pending" | "approved" | "rejected";
}

const seedRequests: Request[] = [
  { id: "BR-311", campaign: "Winter Full-Home Renovation — Dhaka", requestedBy: "Campaign Optimiser", change: "+15% daily budget (৳1,800 → ৳2,070)", reason: "Cost per lead is 39% below the account average and frequency is 2.1.", at: new Date(Date.now() - 3 * 3600_000).toISOString(), status: "pending" },
  { id: "BR-310", campaign: "Modular Kitchen — Retargeting", requestedBy: "Campaign Optimiser", change: "Creative refresh, same budget", reason: "Frequency crossed 4.8. No spend change requested.", at: new Date(Date.now() - 26 * 3600_000).toISOString(), status: "pending" },
  { id: "BR-309", campaign: "Wardrobe Season — Video Views", requestedBy: "Arif Rahman Chowdhury", change: "Reallocate ৳400/day to CMP-901", reason: "Paused campaign underperformed by 2.4× on CPL.", at: new Date(Date.now() - 50 * 3600_000).toISOString(), status: "approved" },
];

export default function BudgetPage() {
  const { autonomy, setAutonomy, campaigns, updateCampaign } = useAppStore();
  const { push } = useToast();
  const [capsOpen, setCapsOpen] = useState(false);
  const [dailyCap, setDailyCap] = useState(String(autonomy.dailySpendCapBdt));
  const [monthlyCap, setMonthlyCap] = useState(String(autonomy.monthlySpendCapBdt));
  const [capError, setCapError] = useState("");
  const [confirmLower, setConfirmLower] = useState(false);
  const [requests, setRequests] = useState<Request[]>(seedRequests);
  const [budgets, setBudgets] = useState<Record<string, string>>({});

  const monthSpend = campaigns.reduce((sum, campaign) => sum + campaign.spentBdt, 0);
  const allocated = campaigns
    .filter((campaign) => campaign.status === "active")
    .reduce((sum, campaign) => sum + campaign.dailyBudgetBdt, 0);

  const saveCaps = () => {
    const daily = Number(dailyCap);
    const monthly = Number(monthlyCap);
    if (!Number.isFinite(daily) || daily < 500) {
      setCapError("Daily cap must be at least ৳500.");
      return;
    }
    if (!Number.isFinite(monthly) || monthly < daily) {
      setCapError("Monthly cap must be at least the daily cap.");
      return;
    }
    if (daily > 50_000 || monthly > 1_500_000) {
      setCapError("That exceeds the maximum this demo allows. Contact OQVIAN support to raise it.");
      return;
    }
    const lowering = daily < autonomy.dailySpendCapBdt || monthly < autonomy.monthlySpendCapBdt;
    if (lowering) {
      setConfirmLower(true);
      return;
    }
    applyCaps(daily, monthly);
  };

  const applyCaps = (daily: number, monthly: number) => {
    setAutonomy({ dailySpendCapBdt: daily, monthlySpendCapBdt: monthly });
    setCapError("");
    setCapsOpen(false);
    push({ title: "Spend caps updated", description: `Daily ${formatBdt(daily)} · monthly ${formatBdt(monthly)}. Every agent inherits the new limit immediately.`, variant: "success" });
  };

  const saveBudget = (campaign: Campaign) => {
    const raw = budgets[campaign.id];
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 100) {
      push({ title: "Budget too low", description: "The minimum daily budget is ৳100.", variant: "warning" });
      return;
    }
    updateCampaign(campaign.id, { dailyBudgetBdt: Math.round(value) });
    setBudgets((prev) => ({ ...prev, [campaign.id]: "" }));
    push({ title: "Daily budget saved", description: `${campaign.name} · ${formatBdt(Math.round(value))}/day.`, variant: "success" });
  };

  const decide = (request: Request, status: "approved" | "rejected") => {
    setRequests((prev) => prev.map((item) => (item.id === request.id ? { ...item, status } : item)));
    push({
      title: status === "approved" ? "Request approved" : "Request rejected",
      description: `${request.campaign} · ${request.change}. Decision recorded against your name.`,
      variant: status === "approved" ? "success" : "info",
    });
  };

  const columns: Column<Campaign>[] = [
    {
      id: "name",
      header: "Campaign",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium">{row.name}</p>
          <p className="text-[10.5px] text-muted-2">{campaignStatusLabel[row.status]} · {row.leads} leads · {formatBdt(row.spentBdt, { compact: true })} spent</p>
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
      id: "current",
      header: "Daily budget",
      align: "right",
      width: "120px",
      cell: (row) => <span className="tabular text-[11.5px]">{formatBdt(row.dailyBudgetBdt)}</span>,
      accessor: (row) => row.dailyBudgetBdt,
    },
    {
      id: "edit",
      header: "Change to",
      align: "right",
      width: "190px",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
          <Input
            value={budgets[row.id] ?? ""}
            onChange={(event) => setBudgets((prev) => ({ ...prev, [row.id]: event.target.value }))}
            placeholder={String(row.dailyBudgetBdt)}
            inputMode="numeric"
            className="h-7 w-20 text-[11px]"
            aria-label={`New daily budget for ${row.name}`}
          />
          <Button size="xs" variant="secondary" disabled={!budgets[row.id]} onClick={() => saveBudget(row)}>Save</Button>
        </div>
      ),
    },
  ];

  const pending = requests.filter((request) => request.status === "pending");

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CircleDollarSign className="size-3" /> Advertising / budget
          </>
        }
        title="Budget and guardrails"
        description="Hard caps the agents cannot cross. Changing a cap is an owner action, and lowering one takes effect immediately."
        meta={
          <>
            <Badge tone="success" dot>Caps enforced</Badge>
            <Badge tone="accent">{pending.length} pending requests</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={<Button size="sm" variant="primary" icon={<Gauge className="size-3.5" />} onClick={() => {
          setDailyCap(String(autonomy.dailySpendCapBdt));
          setMonthlyCap(String(autonomy.monthlySpendCapBdt));
          setCapError("");
          setCapsOpen(true);
        }}>Change caps</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Daily cap", value: formatBdt(autonomy.dailySpendCapBdt), hint: "Hard ceiling per day" },
          { label: "Monthly cap", value: formatBdt(autonomy.monthlySpendCapBdt), hint: "Rolling month" },
          { label: "Allocated per day", value: formatBdt(allocated), hint: `${Math.round((allocated / autonomy.dailySpendCapBdt) * 100)}% of the daily cap` },
          { label: "Spent this month", value: formatBdt(monthSpend), hint: `${Math.round((monthSpend / autonomy.monthlySpendCapBdt) * 100)}% of the monthly cap` },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[20px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Monthly pacing" subtitle="Cumulative spend against the cap." icon={<Gauge className="size-4" />} />
          <CardBody>
            <LineTrend
              data={pacing}
              xKey="day"
              height={260}
              series={[
                { key: "spend", label: "Cumulative spend", color: "var(--chart-1)" },
                { key: "cap", label: "Monthly cap", color: "var(--chart-4)" },
              ]}
              fmt={(value) => formatBdt(value, { compact: true })}
            />
            <div className="mt-3 border-t border-border pt-3">
              <BudgetPacing spent={monthSpend} cap={autonomy.monthlySpendCapBdt} />
            </div>
          </CardBody>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Today" subtitle={`${formatDate(new Date().toISOString(), { short: true })} · Asia/Dhaka`} icon={<CircleDollarSign className="size-4" />} />
            <CardBody className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-muted">Spent today</span>
                  <span className="tabular">{formatBdt(adAccount.todaySpendBdt)} / {formatBdt(autonomy.dailySpendCapBdt)}</span>
                </div>
                <Progress value={(adAccount.todaySpendBdt / autonomy.dailySpendCapBdt) * 100} height={6} tone={adAccount.todaySpendBdt / autonomy.dailySpendCapBdt > 0.85 ? "warning" : "success"} />
              </div>
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[10.5px] text-muted-2">Automatic stop</p>
                <p className="mt-1 text-[11px] leading-4 text-muted">
                  At 100% of the daily cap, the optimiser pauses delivery rather than overspending. It cannot raise the cap.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-2">
                <Lock className="size-3" /> Cap changes require owner role.
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Other limits" subtitle="Set alongside the spend caps." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-2 text-[11px]">
              <div className="flex items-center justify-between"><span className="text-muted">Outbound calling</span><span className={autonomy.outboundCallingEnabled ? "text-success" : "text-warning"}>{autonomy.outboundCallingEnabled ? "enabled" : "off"}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Recording consent</span><span>{autonomy.recordingConsentRequired ? "required" : "not required"}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Approval timeout</span><span>{autonomy.approvalTimeoutMinutes} min</span></div>
              <div className="flex items-center justify-between"><span className="text-muted">Payments autonomy</span><span className="capitalize">{autonomy.payments}</span></div>
              <p className="border-t border-border pt-2 text-[10px] leading-4 text-muted-2">
                A spend approval expires after {autonomy.approvalTimeoutMinutes} minutes and must be re-requested.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Per-campaign allocation" subtitle="Change a daily budget; the total is checked against the cap." icon={<CircleDollarSign className="size-4" />} />
          <DataTable data={campaigns} columns={columns} pageSize={8} dense />
        </Card>

        <Card>
          <CardHeader title="Approval requests" subtitle="Budget and creative changes waiting on you." icon={<TriangleExclamationPoint className="size-4" />} />
          <CardBody className="space-y-2">
            {requests.map((request) => (
              <div key={request.id} className="rounded-lg border border-border bg-surface p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-medium">{request.campaign}</span>
                  <Badge tone={request.status === "pending" ? "accent" : request.status === "approved" ? "success" : "neutral"} className="px-1.5 text-[9px]">
                    {request.status}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[10.5px] text-muted">{request.change}</p>
                <p className="mt-0.5 text-[10px] leading-3.5 text-muted-2">{request.reason}</p>
                {request.status === "pending" && (
                  <div className="mt-1.5 flex gap-1.5">
                    <Button size="xs" variant="primary" onClick={() => decide(request, "approved")}>Approve</Button>
                    <Button size="xs" variant="ghost" onClick={() => decide(request, "rejected")}>Reject</Button>
                  </div>
                )}
              </div>
            ))}
            {pending.length === 0 && <p className="py-4 text-center text-[11px] text-muted-2">Nothing waiting. You are caught up.</p>}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Caps and spend figures are demo values. In production the cap is enforced server-side before any Meta budget call, and
        every override writes an owner-attributed audit entry.
      </ProvenanceNote>

      <Modal
        open={capsOpen}
        onClose={() => setCapsOpen(false)}
        title="Change spend caps"
        description="These limits apply to every advertising agent immediately."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setCapsOpen(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={saveCaps}>Save caps</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Daily cap (৳)" required error={capError || undefined} hint="Minimum ৳500, maximum ৳50,000 in this demo.">
            <Input value={dailyCap} onChange={(event) => setDailyCap(event.target.value)} inputMode="numeric" />
          </Field>
          <Field label="Monthly cap (৳)" required hint="Must be at least the daily cap.">
            <Input value={monthlyCap} onChange={(event) => setMonthlyCap(event.target.value)} inputMode="numeric" />
          </Field>
          <div className="rounded-lg border border-warning/25 bg-warning-soft px-3 py-2 text-[10.5px] leading-4 text-muted">
            Lowering a cap takes effect immediately. Running campaigns are paused if their allocation exceeds the new daily limit.
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmLower}
        onClose={() => setConfirmLower(false)}
        onConfirm={() => applyCaps(Number(dailyCap), Number(monthlyCap))}
        title="Lower the spend caps now?"
        description="Any campaign whose daily budget exceeds the new cap is paused. This is recorded as an owner action."
        confirmLabel="Lower caps"
        destructive
      />
    </>
  );
}
