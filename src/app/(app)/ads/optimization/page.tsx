"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Brain, Check, RefreshCw, ShieldCheck, Sparkles, Target, X } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { RiskTag, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { cpl, roas } from "@/components/domain/campaign-detail";
import { useAppStore, useToast } from "@/lib/store";
import { formatBdt, formatNumber } from "@/lib/format";

export default function OptimizationPage() {
  const { campaigns } = useAppStore();
  const { push } = useToast();
  const [filter, setFilter] = useState<"open" | "low" | "all">("open");
  const [handled, setHandled] = useState<Record<string, "accepted" | "dismissed">>({});

  const recommendations = useMemo(
    () =>
      campaigns
        .filter((campaign) => campaign.recommendation)
        .map((campaign) => ({ campaign, recommendation: campaign.recommendation! })),
    [campaigns],
  );

  const visible = recommendations.filter((item) => {
    const decision = handled[item.campaign.id];
    if (filter === "open") return !decision;
    if (filter === "low") return item.recommendation.risk === "low";
    return true;
  });

  const decide = (campaignId: string, campaignName: string, decision: "accepted" | "dismissed") => {
    setHandled((prev) => ({ ...prev, [campaignId]: decision }));
    push({
      title: decision === "accepted" ? "Recommendation queued" : "Recommendation dismissed",
      description:
        decision === "accepted"
          ? `${campaignName} · the ads operator will prepare the change for approval. Nothing is applied directly.`
          : `${campaignName} · the analyst will not repeat this suggestion for seven days.`,
      variant: decision === "accepted" ? "success" : "info",
    });
  };

  const totalLeads = campaigns.reduce((sum, campaign) => sum + campaign.leads, 0);
  const accountCpl = campaigns.reduce((sum, campaign) => sum + campaign.spentBdt, 0) / Math.max(1, totalLeads);

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Sparkles className="size-3" /> Advertising / optimisation
          </>
        }
        title="Optimisation"
        description="The analyst reads delivery data and proposes changes with an expected impact and a confidence score. You decide what runs."
        meta={
          <>
            <Badge tone="accent">{recommendations.filter((item) => !handled[item.campaign.id]).length} open</Badge>
            <Badge tone="outline">Advisory only</Badge>
            <SourceTag source="simulated" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<RefreshCw className="size-3.5" />}
            onClick={() => {
              setHandled({});
              push({ title: "Analysis re-run", description: "The analyst re-scored every campaign against the last 7 days of demo delivery.", variant: "info" });
            }}
          >
            Re-run analysis
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Open recommendations", value: String(recommendations.filter((item) => !handled[item.campaign.id]).length), hint: "Awaiting a decision" },
          { label: "Account CPL", value: formatBdt(accountCpl, { precise: true }), hint: "Blended, all campaigns" },
          { label: "Best campaign", value: "3.86×", hint: "Winter full-home" },
          { label: "Estimated upside", value: "+11 leads/mo", hint: "If low-risk items are accepted" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-muted">{item.label}</p>
            <p className="mt-1.5 text-[20px] font-semibold tabular">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-muted-2">{item.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold">Recommendations</p>
        <Tabs
          value={filter}
          onValueChange={setFilter}
          size="sm"
          tabs={[
            { id: "open", label: "Open" },
            { id: "low", label: "Low risk" },
            { id: "all", label: "All" },
          ]}
        />
      </div>

      <div className="mt-3 grid gap-4 xl:grid-cols-2">
        {visible.map(({ campaign, recommendation }) => {
          const decision = handled[campaign.id];
          return (
            <Card key={campaign.id} className={decision ? "opacity-70" : undefined}>
              <CardHeader
                title={recommendation.title}
                subtitle={`${campaign.name} · ${campaign.id}`}
                icon={<Brain className="size-4" />}
                actions={<RiskTag risk={recommendation.risk} />}
              />
              <CardBody className="space-y-3">
                <p className="text-[11.5px] leading-5 text-muted">{recommendation.detail}</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Expected</p>
                    <p className="mt-0.5 text-[10.5px] leading-3.5 text-foreground">{recommendation.impact}</p>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Confidence</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular">{Math.round(recommendation.confidence * 100)}%</p>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-2">
                    <p className="text-[9.5px] uppercase tracking-[0.06em] text-muted-2">Current CPL</p>
                    <p className="mt-0.5 text-[13px] font-semibold tabular">{campaign.leads ? formatBdt(cpl(campaign), { precise: true }) : "—"}</p>
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <span className="text-muted-2">Model confidence</span>
                    <span className="tabular text-muted-2">{Math.round(recommendation.confidence * 100)}%</span>
                  </div>
                  <Progress value={recommendation.confidence * 100} height={4} tone={recommendation.confidence > 0.75 ? "success" : "warning"} />
                </div>
                {decision ? (
                  <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-2 text-[11px]">
                    {decision === "accepted" ? <Check className="size-3.5 text-success" /> : <X className="size-3.5 text-muted-2" />}
                    <span className="capitalize">{decision}</span>
                    <span className="text-muted-2">· recorded against your name</span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" icon={<Check className="size-3.5" />} onClick={() => decide(campaign.id, campaign.name, "accepted")}>
                      Accept
                    </Button>
                    <Button size="sm" variant="ghost" icon={<X className="size-3.5" />} onClick={() => decide(campaign.id, campaign.name, "dismissed")}>
                      Dismiss
                    </Button>
                    <span className="ml-auto self-center text-[10px] text-muted-2">ROAS {roas(campaign) ? `${roas(campaign).toFixed(2)}×` : "—"}</span>
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
        {visible.length === 0 && (
          <Card className="xl:col-span-2">
            <CardBody className="py-10 text-center">
              <Check className="mx-auto size-5 text-success" />
              <p className="mt-2 text-[13px] font-medium">Nothing open in this view</p>
              <p className="mt-0.5 text-[11.5px] text-muted">Switch to “All” to see decisions you already made.</p>
            </CardBody>
          </Card>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="What the optimiser may change by itself" subtitle="Autonomy is a dial, not a switch." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-2 text-[11px] leading-4 text-muted">
            {[
              ["Pause an ad set with zero leads after ৳3,000 spend", "allowed", true],
              ["Shift up to 10% of budget between ad sets in the same campaign", "allowed", true],
              ["Refresh creative from the approved library", "needs review", false],
              ["Raise a campaign's daily budget", "owner approval", false],
              ["Change the audience or add a new custom audience", "owner approval", false],
              ["Create a new campaign", "owner approval", false],
            ].map(([label, status, allowed]) => (
              <div key={String(label)} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0">
                <span>{label}</span>
                <Badge tone={allowed ? "success" : "warning"} className="shrink-0">{status}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Why the analyst is cautious" subtitle="Limits of the model." icon={<Target className="size-4" />} />
          <CardBody className="space-y-2 text-[11px] leading-4 text-muted">
            <p>Attribution is first-touch and modelled, so a cheap lead is not automatically a good lead.</p>
            <p>Bangla creative fatigue is harder to detect than English because the sample is smaller.</p>
            <p>The model has not seen a full Ramadan or Eid cycle for this account. Seasonal claims are marked low confidence.</p>
            <p>Any recommendation that changes spend above the cap is routed to budget approvals instead of being applied.</p>
            <Link href="/ads/budget" className="inline-flex items-center gap-1 pt-1 text-[11px] font-medium text-primary hover:underline">
              Review the caps <ArrowRight className="size-3" />
            </Link>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Optimisation output is simulated from seeded campaign data. Accepting a recommendation queues a proposal for a human; it
        does not change any ad account.
      </ProvenanceNote>
    </>
  );
}
